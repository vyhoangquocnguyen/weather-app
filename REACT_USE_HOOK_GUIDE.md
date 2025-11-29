# React `use()` Hook - Complete Study Guide

A comprehensive guide to understanding and implementing React's new `use()` hook, introduced in React 19.

---

## 📚 Table of Contents

1. [What is the `use()` Hook?](#what-is-the-use-hook)
2. [How It Works](#how-it-works)
3. [Implementation Guide](#implementation-guide)
4. [Pros & Cons](#pros--cons)
5. [Use Cases](#use-cases)
6. [Common Mistakes](#common-mistakes)
7. [Best Practices](#best-practices)
8. [Comparison with Other Approaches](#comparison-with-other-approaches)
9. [Real-World Examples](#real-world-examples)
10. [Migration Guide](#migration-guide)

---

## 🎯 What is the `use()` Hook?

The `use()` hook is a new React primitive that allows you to **read the value of a resource** like a Promise or Context directly in your component.

### Key Characteristics:

- **Unwraps Promises** - Suspends component until promise resolves
- **Works with Context** - Can read context values conditionally
- **Integrates with Suspense** - Automatic loading states
- **Server Component Friendly** - Designed for React Server Components
- **Can be called conditionally** - Unlike other hooks!

### Basic Syntax:

```typescript
import { use } from "react";

const value = use(promise);
// or
const value = use(context);
```

---

## ⚙️ How It Works

### The Magic Behind `use()`

When you call `use()` with a promise:

1. **First Render**: Promise is pending → Component suspends → Suspense fallback shows
2. **Promise Resolves**: Component re-renders → `use()` returns the resolved value
3. **Promise Rejects**: Nearest Error Boundary catches the error

```typescript
// Component suspends here if promise is pending
const data = use(fetchData());

// This code only runs after promise resolves
return <div>{data.name}</div>;
```

### Under the Hood:

```typescript
// Simplified mental model
function use(promise) {
  if (promise.status === "pending") {
    throw promise; // Suspense catches this
  }
  if (promise.status === "rejected") {
    throw promise.reason; // Error Boundary catches this
  }
  return promise.value; // Promise resolved, return value
}
```

---

## 🛠️ Implementation Guide

### Step 1: Basic Promise Unwrapping

#### Server Component (Simplest):

```typescript
// app/users/page.tsx
import { use } from "react";

async function fetchUsers() {
  const res = await fetch("https://api.example.com/users");
  return res.json();
}

export default function UsersPage() {
  // use() unwraps the promise
  const users = use(fetchUsers());

  return (
    <ul>
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

#### With Suspense Boundary:

```typescript
// app/users/page.tsx
import { Suspense } from "react";

export default function UsersPage() {
  return (
    <Suspense fallback={<div>Loading users...</div>}>
      <UserList />
    </Suspense>
  );
}

function UserList() {
  const users = use(fetchUsers());

  return (
    <ul>
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

---

### Step 2: Client Component with `use()`

Client components require promise state management:

```typescript
"use client";

import { use, useState, useTransition, Suspense } from "react";

async function fetchUser(id: string) {
  const res = await fetch(`/api/users/${id}`);
  return res.json();
}

export default function UserProfile() {
  // Store promise in state
  const [userPromise, setUserPromise] = useState(() => fetchUser("1"));
  const [isPending, startTransition] = useTransition();

  const handleChangeUser = (newId: string) => {
    startTransition(() => {
      // Update promise to trigger re-fetch
      setUserPromise(fetchUser(newId));
    });
  };

  return (
    <div>
      <button onClick={() => handleChangeUser("2")}>Load User 2</button>

      <Suspense fallback={<div>Loading...</div>}>
        <UserDisplay userPromise={userPromise} />
      </Suspense>
    </div>
  );
}

function UserDisplay({ userPromise }: { userPromise: Promise<any> }) {
  const user = use(userPromise);

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

**Key Points:**

- Promise must be stored in state
- Use `useTransition` for smooth updates
- Separate component for `use()` call inside Suspense

---

### Step 3: Conditional Data Fetching

Unlike other hooks, `use()` can be called conditionally!

```typescript
function UserProfile({ userId, showDetails }: Props) {
  // ✅ This is allowed with use()!
  const user = use(fetchUser(userId));

  // Conditional use() call
  const details = showDetails ? use(fetchUserDetails(userId)) : null;

  return (
    <div>
      <h1>{user.name}</h1>
      {details && <p>{details.bio}</p>}
    </div>
  );
}
```

**Why this works:**

- `use()` is not a traditional hook
- It's a primitive that integrates with Suspense
- Can be used in loops, conditions, and callbacks

---

### Step 4: Reading Context with `use()`

```typescript
import { use, createContext } from "react";

const ThemeContext = createContext("light");

function ThemedButton() {
  // Can be called conditionally!
  const theme = use(ThemeContext);

  return <button className={theme === "dark" ? "dark-btn" : "light-btn"}>Click me</button>;
}

// Traditional useContext can't do this:
function ConditionalTheme({ useTheme }: { useTheme: boolean }) {
  // ✅ Works with use()
  const theme = useTheme ? use(ThemeContext) : "light";

  // ❌ Would error with useContext
  // const theme = useTheme ? useContext(ThemeContext) : 'light';

  return <div className={theme}>Content</div>;
}
```

---

### Step 5: Error Handling

```typescript
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

export default function DataPage() {
  return (
    <ErrorBoundary fallback={<div>Error loading data!</div>}>
      <Suspense fallback={<div>Loading...</div>}>
        <DataDisplay />
      </Suspense>
    </ErrorBoundary>
  );
}

function DataDisplay() {
  // If promise rejects, ErrorBoundary catches it
  const data = use(fetchData());

  return <div>{data.content}</div>;
}
```

**Error Boundary Component:**

```typescript
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}
```

---

### Step 6: Parallel Data Fetching

Fetch multiple resources in parallel:

```typescript
function Dashboard() {
  // All promises start fetching immediately
  const userPromise = fetchUser();
  const postsPromise = fetchPosts();
  const commentsPromise = fetchComments();

  return (
    <div>
      <Suspense fallback={<div>Loading user...</div>}>
        <UserSection userPromise={userPromise} />
      </Suspense>

      <Suspense fallback={<div>Loading posts...</div>}>
        <PostsSection postsPromise={postsPromise} />
      </Suspense>

      <Suspense fallback={<div>Loading comments...</div>}>
        <CommentsSection commentsPromise={commentsPromise} />
      </Suspense>
    </div>
  );
}

function UserSection({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise);
  return <div>{user.name}</div>;
}
```

**Benefits:**

- All fetches start simultaneously
- Each section can load independently
- Better perceived performance

---

### Step 7: Dependent Data Fetching

Fetch data that depends on other data:

```typescript
function UserPosts({ userId }: { userId: string }) {
  // First, get user data
  const user = use(fetchUser(userId));

  // Then, fetch posts using user's ID
  // This only starts after user data is available
  const posts = use(fetchUserPosts(user.id));

  return (
    <div>
      <h1>{user.name}'s Posts</h1>
      <ul>
        {posts.map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
    </div>
  );
}
```

---

## ⚖️ Pros & Cons

### ✅ Advantages

#### 1. **Simpler Code**

```typescript
// Before (useState + useEffect)
const [data, setData] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

useEffect(() => {
  fetchData()
    .then(setData)
    .catch(setError)
    .finally(() => setLoading(false));
}, []);

// After (use())
const data = use(fetchData());
// Loading and error handled by Suspense and ErrorBoundary
```

#### 2. **Conditional Calls**

```typescript
// ✅ Allowed with use()
const data = condition ? use(fetchA()) : use(fetchB());

// ❌ Not allowed with useEffect/useState
if (condition) {
  useEffect(() => {}, []); // Error!
}
```

#### 3. **Better TypeScript Support**

```typescript
// Type is automatically inferred
const user = use(fetchUser()); // user: User (not User | null)
```

#### 4. **Automatic Suspense Integration**

- No manual loading states
- Declarative loading UI
- Better UX with streaming

#### 5. **Server Component Optimized**

- Works seamlessly with RSC
- Automatic caching
- Better performance

---

### ❌ Disadvantages

#### 1. **Requires Suspense Boundaries**

```typescript
// Must wrap in Suspense
<Suspense fallback={<Loading />}>
  <Component /> {/* uses use() */}
</Suspense>
```

#### 2. **Less Control Over Loading States**

```typescript
// Can't easily show inline loading for specific fields
// Before: <div>{loading ? 'Loading...' : data.name}</div>
// After: Entire component suspends
```

#### 3. **Error Boundary Required**

```typescript
// Must set up error boundaries
<ErrorBoundary fallback={<Error />}>
  <Suspense fallback={<Loading />}>
    <Component />
  </Suspense>
</ErrorBoundary>
```

#### 4. **Promise State Management in Client Components**

```typescript
// Need to manage promise in state
const [promise, setPromise] = useState(() => fetch());
// More complex than simple useState
```

#### 5. **Learning Curve**

- New mental model
- Different from traditional hooks
- Requires understanding Suspense

#### 6. **Limited Browser Support**

- Requires React 19+
- Not all frameworks support it yet
- May need polyfills

---

## 🎯 Use Cases

### ✅ Perfect For:

#### 1. **Server Components**

```typescript
// app/products/page.tsx
export default function ProductsPage() {
  const products = use(fetchProducts());
  return <ProductList products={products} />;
}
```

#### 2. **URL-Based Data Fetching**

```typescript
// app/user/[id]/page.tsx
export default function UserPage({ params }: { params: { id: string } }) {
  const user = use(fetchUser(params.id));
  return <UserProfile user={user} />;
}
```

#### 3. **Parallel Data Loading**

```typescript
function Dashboard() {
  const statsPromise = fetchStats();
  const usersPromise = fetchUsers();

  return (
    <>
      <Suspense fallback={<StatsSkeleton />}>
        <Stats promise={statsPromise} />
      </Suspense>
      <Suspense fallback={<UsersSkeleton />}>
        <Users promise={usersPromise} />
      </Suspense>
    </>
  );
}
```

#### 4. **Conditional Context Reading**

```typescript
function Component({ useAuth }: { useAuth: boolean }) {
  const user = useAuth ? use(AuthContext) : null;
  return <div>{user?.name ?? "Guest"}</div>;
}
```

#### 5. **Streaming SSR**

```typescript
// Data streams to client as it becomes available
export default function Page() {
  const data = use(fetchData());
  return <div>{data.content}</div>;
}
```

---

### ❌ Not Ideal For:

#### 1. **Interactive Search/Filtering**

```typescript
// Better with useState + useEffect
function SearchResults() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  useEffect(() => {
    search(query).then(setResults);
  }, [query]);

  return <input onChange={(e) => setQuery(e.target.value)} />;
}
```

#### 2. **Forms with Validation**

```typescript
// Better with controlled components
function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // use() doesn't help here
}
```

#### 3. **Real-Time Data (WebSockets)**

```typescript
// Better with useEffect + state
function Chat() {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const ws = new WebSocket("ws://...");
    ws.onmessage = (e) => setMessages((prev) => [...prev, e.data]);
  }, []);
}
```

#### 4. **Optimistic Updates**

```typescript
// Better with manual state management
function TodoList() {
  const [todos, setTodos] = useState([]);

  const addTodo = async (text) => {
    // Optimistically add
    setTodos((prev) => [...prev, { text, id: "temp" }]);
    // Then sync with server
    await saveTodo(text);
  };
}
```

#### 5. **Complex Loading States**

```typescript
// Better when you need granular control
function Profile() {
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);

  // Different loading states for different sections
}
```

---

## ⚠️ Common Mistakes

### 1. **Forgetting Suspense Boundary**

❌ **Wrong:**

```typescript
function App() {
  return <UserProfile />; // Will error!
}

function UserProfile() {
  const user = use(fetchUser());
  return <div>{user.name}</div>;
}
```

✅ **Correct:**

```typescript
function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <UserProfile />
    </Suspense>
  );
}
```

---

### 2. **Creating New Promises on Every Render**

❌ **Wrong:**

```typescript
function UserProfile() {
  // New promise created every render!
  const user = use(fetchUser());
  return <div>{user.name}</div>;
}
```

✅ **Correct:**

```typescript
// Server Component - promise created once
export default function UserProfile() {
  const user = use(fetchUser());
  return <div>{user.name}</div>;
}

// Or Client Component - memoize promise
("use client");
function UserProfile() {
  const [userPromise] = useState(() => fetchUser());
  const user = use(userPromise);
  return <div>{user.name}</div>;
}
```

---

### 3. **Not Handling Errors**

❌ **Wrong:**

```typescript
function App() {
  return (
    <Suspense fallback={<Loading />}>
      <DataDisplay /> {/* If promise rejects, app crashes! */}
    </Suspense>
  );
}
```

✅ **Correct:**

```typescript
function App() {
  return (
    <ErrorBoundary fallback={<Error />}>
      <Suspense fallback={<Loading />}>
        <DataDisplay />
      </Suspense>
    </ErrorBoundary>
  );
}
```

---

### 4. **Mixing use() with useState for Same Data**

❌ **Wrong:**

```typescript
function UserProfile() {
  const user = use(fetchUser());
  const [userData, setUserData] = useState(user); // Redundant!

  return <div>{userData.name}</div>;
}
```

✅ **Correct:**

```typescript
function UserProfile() {
  const user = use(fetchUser());
  return <div>{user.name}</div>;
}
```

---

### 5. **Using in Client Component Without Promise State**

❌ **Wrong:**

```typescript
"use client";
function SearchResults({ query }: { query: string }) {
  // New promise every time query changes!
  const results = use(search(query));
  return <div>{results.length} results</div>;
}
```

✅ **Correct:**

```typescript
"use client";
function SearchResults({ query }: { query: string }) {
  const [resultsPromise, setResultsPromise] = useState(() => search(query));

  useEffect(() => {
    setResultsPromise(search(query));
  }, [query]);

  return (
    <Suspense fallback={<Loading />}>
      <Results promise={resultsPromise} />
    </Suspense>
  );
}

function Results({ promise }: { promise: Promise<any> }) {
  const results = use(promise);
  return <div>{results.length} results</div>;
}
```

---

### 6. **Forgetting useTransition for Updates**

❌ **Wrong:**

```typescript
"use client";
function UserList() {
  const [userPromise, setUserPromise] = useState(() => fetchUsers());

  const refresh = () => {
    setUserPromise(fetchUsers()); // Jarring UI update!
  };

  return <button onClick={refresh}>Refresh</button>;
}
```

✅ **Correct:**

```typescript
"use client";
function UserList() {
  const [userPromise, setUserPromise] = useState(() => fetchUsers());
  const [isPending, startTransition] = useTransition();

  const refresh = () => {
    startTransition(() => {
      setUserPromise(fetchUsers()); // Smooth transition!
    });
  };

  return (
    <button onClick={refresh} disabled={isPending}>
      {isPending ? "Refreshing..." : "Refresh"}
    </button>
  );
}
```

---

### 7. **Not Caching Promises**

❌ **Wrong:**

```typescript
// Every component instance fetches separately
function UserCard({ userId }: { userId: string }) {
  const user = use(fetchUser(userId));
  return <div>{user.name}</div>;
}

function App() {
  return (
    <>
      <UserCard userId="1" /> {/* Fetch 1 */}
      <UserCard userId="1" /> {/* Fetch 2 - duplicate! */}
    </>
  );
}
```

✅ **Correct:**

```typescript
// Cache promises at higher level
const userCache = new Map<string, Promise<User>>();

function getCachedUser(userId: string) {
  if (!userCache.has(userId)) {
    userCache.set(userId, fetchUser(userId));
  }
  return userCache.get(userId)!;
}

function UserCard({ userId }: { userId: string }) {
  const user = use(getCachedUser(userId)); // Reuses promise
  return <div>{user.name}</div>;
}
```

---

## 🎓 Best Practices

### 1. **Always Wrap in Suspense and ErrorBoundary**

```typescript
function App() {
  return (
    <ErrorBoundary fallback={<ErrorFallback />}>
      <Suspense fallback={<LoadingFallback />}>
        <YourComponent />
      </Suspense>
    </ErrorBoundary>
  );
}
```

---

### 2. **Use Multiple Suspense Boundaries for Better UX**

```typescript
function Dashboard() {
  return (
    <div>
      {/* Header loads independently */}
      <Suspense fallback={<HeaderSkeleton />}>
        <Header />
      </Suspense>

      {/* Main content loads independently */}
      <Suspense fallback={<ContentSkeleton />}>
        <MainContent />
      </Suspense>

      {/* Sidebar loads independently */}
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar />
      </Suspense>
    </div>
  );
}
```

---

### 3. **Implement Promise Caching**

```typescript
// lib/cache.ts
const promiseCache = new Map<string, Promise<any>>();

export function cachedFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  if (!promiseCache.has(key)) {
    promiseCache.set(key, fetcher());
  }
  return promiseCache.get(key)!;
}

// Usage
function UserProfile({ userId }: { userId: string }) {
  const user = use(cachedFetch(`user-${userId}`, () => fetchUser(userId)));
  return <div>{user.name}</div>;
}
```

---

### 4. **Use useTransition for Smooth Updates**

```typescript
"use client";
function DataTable() {
  const [dataPromise, setDataPromise] = useState(() => fetchData());
  const [isPending, startTransition] = useTransition();

  const refresh = () => {
    startTransition(() => {
      setDataPromise(fetchData());
    });
  };

  return (
    <div>
      <button onClick={refresh} disabled={isPending}>
        {isPending ? "Refreshing..." : "Refresh"}
      </button>
      <Suspense fallback={<TableSkeleton />}>
        <Table dataPromise={dataPromise} />
      </Suspense>
    </div>
  );
}
```

---

### 5. **Separate Data Fetching from Rendering**

```typescript
// ✅ Good: Separate concerns
function UserPage({ userId }: { userId: string }) {
  const userPromise = fetchUser(userId);

  return (
    <Suspense fallback={<Loading />}>
      <UserDisplay userPromise={userPromise} />
    </Suspense>
  );
}

function UserDisplay({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise);
  return <div>{user.name}</div>;
}
```

---

### 6. **Provide Meaningful Fallbacks**

```typescript
function ProductList() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      }>
      <Products />
    </Suspense>
  );
}
```

---

### 7. **Type Your Promises Properly**

```typescript
interface User {
  id: string;
  name: string;
  email: string;
}

async function fetchUser(id: string): Promise<User> {
  const res = await fetch(`/api/users/${id}`);
  return res.json();
}

function UserProfile({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise); // user is typed as User
  return <div>{user.name}</div>;
}
```

---

## 📊 Comparison with Other Approaches

### use() vs useState + useEffect

| Aspect                   | `use()`              | `useState + useEffect` |
| ------------------------ | -------------------- | ---------------------- |
| **Code Complexity**      | Simple               | More boilerplate       |
| **Loading State**        | Automatic (Suspense) | Manual                 |
| **Error Handling**       | Error Boundary       | Try-catch + state      |
| **Re-fetching**          | New promise          | Call function again    |
| **Conditional Calls**    | ✅ Allowed           | ❌ Not allowed         |
| **Server Components**    | ✅ Works great       | ❌ Not available       |
| **Fine-grained Control** | ❌ Limited           | ✅ Full control        |

**Example Comparison:**

```typescript
// use()
function UserProfile() {
  const user = use(fetchUser());
  return <div>{user.name}</div>;
}

// useState + useEffect
function UserProfile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUser()
      .then(setUser)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  return <div>{user.name}</div>;
}
```

---

### use() vs React Query / SWR

| Aspect             | `use()`  | React Query / SWR |
| ------------------ | -------- | ----------------- |
| **Bundle Size**    | Built-in | External library  |
| **Caching**        | Manual   | Automatic         |
| **Revalidation**   | Manual   | Automatic         |
| **Mutations**      | Manual   | Built-in          |
| **DevTools**       | ❌ No    | ✅ Yes            |
| **Learning Curve** | Medium   | Medium-High       |
| **Flexibility**    | Medium   | High              |

**Example Comparison:**

```typescript
// use()
function UserProfile() {
  const user = use(cachedFetch("user", fetchUser));
  return <div>{user.name}</div>;
}

// React Query
function UserProfile() {
  const {
    data: user,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["user"],
    queryFn: fetchUser,
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error!</div>;
  return <div>{user.name}</div>;
}
```

---

### use() vs Async/Await in Server Components

| Aspect                | `use()`        | `async/await`        |
| --------------------- | -------------- | -------------------- |
| **Syntax**            | `use(promise)` | `await promise`      |
| **Streaming**         | ✅ Supports    | ❌ Blocks            |
| **Parallel Fetching** | ✅ Easy        | Requires Promise.all |
| **Conditional**       | ✅ Yes         | ✅ Yes               |
| **Client Components** | ✅ Works       | ❌ Not allowed       |

**Example Comparison:**

```typescript
// use() - Streams to client
export default function Page() {
  const user = use(fetchUser());
  const posts = use(fetchPosts()); // Fetches in parallel

  return (
    <>
      <h1>{user.name}</h1>
      <PostList posts={posts} />
    </>
  );
}

// async/await - Waits for all data
export default async function Page() {
  const user = await fetchUser();
  const posts = await fetchPosts(); // Waits for user first

  return (
    <>
      <h1>{user.name}</h1>
      <PostList posts={posts} />
    </>
  );
}
```

---

## 🌍 Real-World Examples

### Example 1: E-commerce Product Page

```typescript
// app/products/[id]/page.tsx
import { Suspense } from "react";
import { use } from "react";

interface PageProps {
  params: { id: string };
}

export default function ProductPage({ params }: PageProps) {
  // Start all fetches immediately
  const productPromise = fetchProduct(params.id);
  const reviewsPromise = fetchReviews(params.id);
  const relatedPromise = fetchRelatedProducts(params.id);

  return (
    <div className="container">
      {/* Product info loads first */}
      <Suspense fallback={<ProductSkeleton />}>
        <ProductInfo productPromise={productPromise} />
      </Suspense>

      {/* Reviews load independently */}
      <Suspense fallback={<ReviewsSkeleton />}>
        <Reviews reviewsPromise={reviewsPromise} />
      </Suspense>

      {/* Related products load last */}
      <Suspense fallback={<RelatedSkeleton />}>
        <RelatedProducts relatedPromise={relatedPromise} />
      </Suspense>
    </div>
  );
}

function ProductInfo({ productPromise }: { productPromise: Promise<Product> }) {
  const product = use(productPromise);

  return (
    <div>
      <h1>{product.name}</h1>
      <p className="price">${product.price}</p>
      <p>{product.description}</p>
      <button>Add to Cart</button>
    </div>
  );
}

function Reviews({ reviewsPromise }: { reviewsPromise: Promise<Review[]> }) {
  const reviews = use(reviewsPromise);

  return (
    <div>
      <h2>Customer Reviews</h2>
      {reviews.map((review) => (
        <div key={review.id}>
          <p>{review.rating} ⭐</p>
          <p>{review.comment}</p>
        </div>
      ))}
    </div>
  );
}
```

---

### Example 2: Social Media Feed

```typescript
"use client";

import { use, useState, useTransition, Suspense } from "react";

interface Post {
  id: string;
  content: string;
  author: string;
}

async function fetchPosts(page: number): Promise<Post[]> {
  const res = await fetch(`/api/posts?page=${page}`);
  return res.json();
}

export default function Feed() {
  const [page, setPage] = useState(1);
  const [postsPromise, setPostsPromise] = useState(() => fetchPosts(1));
  const [isPending, startTransition] = useTransition();

  const loadMore = () => {
    startTransition(() => {
      const nextPage = page + 1;
      setPage(nextPage);
      setPostsPromise(fetchPosts(nextPage));
    });
  };

  return (
    <div>
      <Suspense fallback={<FeedSkeleton />}>
        <PostList postsPromise={postsPromise} />
      </Suspense>

      <button onClick={loadMore} disabled={isPending}>
        {isPending ? "Loading..." : "Load More"}
      </button>
    </div>
  );
}

function PostList({ postsPromise }: { postsPromise: Promise<Post[]> }) {
  const posts = use(postsPromise);

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <article key={post.id} className="border p-4 rounded">
          <h3 className="font-bold">{post.author}</h3>
          <p>{post.content}</p>
        </article>
      ))}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="border p-4 rounded animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        </div>
      ))}
    </div>
  );
}
```

---

### Example 3: Dashboard with Multiple Data Sources

```typescript
import { Suspense } from "react";
import { use } from "react";
import { ErrorBoundary } from "react-error-boundary";

export default function Dashboard() {
  // All fetches start immediately in parallel
  const statsPromise = fetchStats();
  const usersPromise = fetchUsers();
  const activityPromise = fetchActivity();
  const revenuePromise = fetchRevenue();

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Each section loads independently */}
      <ErrorBoundary fallback={<ErrorCard title="Stats" />}>
        <Suspense fallback={<StatsSkeleton />}>
          <StatsCard statsPromise={statsPromise} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={<ErrorCard title="Users" />}>
        <Suspense fallback={<UsersSkeleton />}>
          <UsersCard usersPromise={usersPromise} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={<ErrorCard title="Activity" />}>
        <Suspense fallback={<ActivitySkeleton />}>
          <ActivityCard activityPromise={activityPromise} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary fallback={<ErrorCard title="Revenue" />}>
        <Suspense fallback={<RevenueSkeleton />}>
          <RevenueCard revenuePromise={revenuePromise} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

function StatsCard({ statsPromise }: { statsPromise: Promise<Stats> }) {
  const stats = use(statsPromise);

  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 className="text-xl font-bold mb-4">Statistics</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-gray-600">Total Users</p>
          <p className="text-3xl font-bold">{stats.totalUsers}</p>
        </div>
        <div>
          <p className="text-gray-600">Active Today</p>
          <p className="text-3xl font-bold">{stats.activeToday}</p>
        </div>
      </div>
    </div>
  );
}

function ErrorCard({ title }: { title: string }) {
  return (
    <div className="bg-red-50 p-6 rounded shadow">
      <h2 className="text-xl font-bold text-red-600 mb-2">{title}</h2>
      <p className="text-red-500">Failed to load data</p>
    </div>
  );
}
```

---

### Example 4: Weather App (Your Use Case!)

```typescript
// Server Component approach
// app/weather/[city]/page.tsx
import { Suspense } from "react";
import { use } from "react";

interface PageProps {
  params: { city: string };
}

export default function WeatherPage({ params }: PageProps) {
  const weatherPromise = getWeatherData(params.city);
  const imagePromise = getUnsplashImage(params.city);

  return (
    <div className="relative w-full h-screen">
      {/* Background image */}
      <Suspense fallback={<div className="bg-gray-900 absolute inset-0" />}>
        <BackgroundImage imagePromise={imagePromise} />
      </Suspense>

      {/* Weather content */}
      <Suspense fallback={<WeatherSkeleton />}>
        <WeatherDisplay weatherPromise={weatherPromise} city={params.city} />
      </Suspense>
    </div>
  );
}

function BackgroundImage({ imagePromise }: { imagePromise: Promise<string | null> }) {
  const imageUrl = use(imagePromise);

  if (!imageUrl) return null;

  return <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${imageUrl})` }} />;
}

function WeatherDisplay({
  weatherPromise,
  city,
}: {
  weatherPromise: Promise<{ data?: WeatherData } | null>;
  city: string;
}) {
  const result = use(weatherPromise);

  if (!result?.data) {
    return <div>No weather data available</div>;
  }

  const { current, location } = result.data;

  return (
    <div className="relative z-10 p-12 text-white">
      <h1 className="text-6xl font-bold">{location.name}</h1>
      <p className="text-9xl font-bold">{Math.round(current.temp_c)}°</p>
      <p className="text-2xl">{current.condition.text}</p>
    </div>
  );
}
```

---

## 🔄 Migration Guide

### Migrating from useState + useEffect

**Before:**

```typescript
function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchUser(userId)
      .then(setUser)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!user) return null;

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

**After:**

```typescript
// Option 1: Server Component (simplest)
export default function UserProfile({ userId }: { userId: string }) {
  const user = use(fetchUser(userId));

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}

// Wrap in parent with Suspense and ErrorBoundary
function UserPage({ userId }: { userId: string }) {
  return (
    <ErrorBoundary fallback={<div>Error loading user</div>}>
      <Suspense fallback={<div>Loading...</div>}>
        <UserProfile userId={userId} />
      </Suspense>
    </ErrorBoundary>
  );
}

// Option 2: Client Component
("use client");
function UserProfile({ userId }: { userId: string }) {
  const [userPromise, setUserPromise] = useState(() => fetchUser(userId));

  useEffect(() => {
    setUserPromise(fetchUser(userId));
  }, [userId]);

  return (
    <ErrorBoundary fallback={<div>Error loading user</div>}>
      <Suspense fallback={<div>Loading...</div>}>
        <UserDisplay userPromise={userPromise} />
      </Suspense>
    </ErrorBoundary>
  );
}

function UserDisplay({ userPromise }: { userPromise: Promise<User> }) {
  const user = use(userPromise);

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

---

### Migration Checklist

- [ ] Identify components that fetch data
- [ ] Determine if they can be Server Components
- [ ] Add Suspense boundaries
- [ ] Add Error Boundaries
- [ ] Replace useState + useEffect with use()
- [ ] Test loading states
- [ ] Test error states
- [ ] Implement promise caching if needed
- [ ] Add useTransition for updates
- [ ] Update TypeScript types

---

## 📚 Additional Resources

### Official Documentation

- [React use() Hook Docs](https://react.dev/reference/react/use)
- [React Suspense](https://react.dev/reference/react/Suspense)
- [Next.js Data Fetching](https://nextjs.org/docs/app/building-your-application/data-fetching)

### Community Resources

- [React 19 Release Notes](https://react.dev/blog/2024/04/25/react-19)
- [Server Components Explained](https://nextjs.org/docs/app/building-your-application/rendering/server-components)

---

## 🎯 Summary

### Key Takeaways:

1. **`use()` is a primitive**, not a traditional hook
2. **Works with Promises and Context**
3. **Requires Suspense and Error Boundaries**
4. **Can be called conditionally** (unlike other hooks)
5. **Best for Server Components** and URL-based data
6. **Not ideal for interactive/dynamic** client-side data fetching
7. **Simplifies code** but requires new mental model

### When to Use:

✅ Server Components ✅ Static/URL-based data ✅ Parallel data fetching ✅ Streaming SSR

### When NOT to Use:

❌ Interactive search/filtering ❌ Forms with validation ❌ Real-time data (WebSockets) ❌ Complex loading states ❌ Optimistic updates

---

**Happy coding with React 19! 🚀**
