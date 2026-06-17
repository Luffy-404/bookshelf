'use client'

import React, { useState, useEffect, Component } from 'react'
import { SessionProvider, signOut, useSession } from 'next-auth/react'
import { ThemeProvider, useTheme } from 'next-themes'
import {
  BookOpen, ArrowRight, ShoppingCart, Menu, X, Sun, Moon, User, LogOut,
  Home as HomeIcon, Store, Package, Star, Search, Filter, ChevronLeft,
  Trash2, Plus, Minus, MapPin, Mail, Lock, Sparkles, CreditCard,
  CheckCircle2, AlertCircle, ChevronRight, LayoutGrid, ClipboardList,
  Library, Users, DollarSign, Heart, Truck, ShieldCheck, Send,
  Feather, Cpu, Briefcase, Landmark, HeartHandshake, Brain, Atom,
  Wallet, BookMarked, Facebook, Twitter, Instagram, Youtube,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, orderStatusStyles } from '@/lib/utils'

/* ─── Error Boundary ─── */
class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground text-sm mb-4">{this.state.error?.message || 'An unexpected error occurred'}</p>
            <button onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload() }} className="h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium">Reload Page</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

/* ─── Simple Router ─── */
export type Route =
  | { page: 'home' }
  | { page: 'shop'; category?: string; search?: string }
  | { page: 'book'; slug: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'profile' }
  | { page: 'orders' }
  | { page: 'order-success'; orderId: string }
  | { page: 'admin' }
  | { page: 'admin-books' }
  | { page: 'admin-book-edit'; bookId?: string }
  | { page: 'admin-orders' }

import { createContext, useContext, useCallback } from 'react'

interface RouterContextType {
  route: Route
  navigate: (route: Route) => void
  goBack: () => void
}

const RouterContext = createContext<RouterContextType>({
  route: { page: 'home' },
  navigate: () => {},
  goBack: () => {},
})

function useRouter() {
  return useContext(RouterContext)
}

function routeToPath(route: Route) {
  if (route.page === 'home') return '/'
  if (route.page === 'shop') {
    const params = new URLSearchParams()
    if (route.category) params.set('category', route.category)
    if (route.search) params.set('search', route.search)
    const query = params.toString()
    return query ? `/shop?${query}` : '/shop'
  }
  if (route.page === 'book') return `/book/${encodeURIComponent(route.slug)}`
  if (route.page === 'cart') return '/cart'
  if (route.page === 'checkout') return '/checkout'
  if (route.page === 'login') return '/login'
  if (route.page === 'register') return '/register'
  if (route.page === 'profile') return '/profile'
  if (route.page === 'orders') return '/orders'
  if (route.page === 'order-success') return `/order/success/${encodeURIComponent(route.orderId)}`
  if (route.page === 'admin') return '/admin/dashboard'
  if (route.page === 'admin-books') return '/admin/books'
  if (route.page === 'admin-orders') return '/admin/orders'
  return '/'
}

function routeFromLocation(fallback: Route): Route {
  if (typeof window === 'undefined') return fallback

  if (window.location.hash) {
    try {
      const oldRoute = JSON.parse(decodeURIComponent(window.location.hash.slice(1))) as Route
      window.history.replaceState(oldRoute, '', routeToPath(oldRoute))
      return oldRoute
    } catch {}
  }

  const { pathname, searchParams } = new URL(window.location.href)
  if (pathname === '/') return { page: 'home' }
  if (pathname === '/shop') {
    return {
      page: 'shop',
      category: searchParams.get('category') || undefined,
      search: searchParams.get('search') || undefined,
    }
  }
  if (pathname.startsWith('/book/')) return { page: 'book', slug: decodeURIComponent(pathname.replace('/book/', '')) }
  if (pathname === '/cart') return { page: 'cart' }
  if (pathname === '/checkout') return { page: 'checkout' }
  if (pathname === '/login') return { page: 'login' }
  if (pathname === '/register') return { page: 'register' }
  if (pathname === '/profile') return { page: 'profile' }
  if (pathname === '/orders') return { page: 'orders' }
  if (pathname.startsWith('/order/success/')) return { page: 'order-success', orderId: decodeURIComponent(pathname.replace('/order/success/', '')) }
  return fallback
}

function RouterProvider({ children, initialRoute = { page: 'home' } }: { children: React.ReactNode; initialRoute?: Route }) {
  const [route, setRoute] = useState<Route>(() => routeFromLocation(initialRoute))

  const navigate = useCallback((newRoute: Route) => {
    setRoute(newRoute)
    window.history.pushState(newRoute, '', routeToPath(newRoute))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back()
      return
    }
    navigate({ page: 'home' })
  }, [navigate])

  useEffect(() => {
    const handlePopState = () => setRoute(routeFromLocation(initialRoute))
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  return (
    <RouterContext.Provider value={{ route, navigate, goBack }}>
      {children}
    </RouterContext.Provider>
  )
}

/* ─── Simple Cart ─── */
interface CartItem {
  id: string
  bookId: string
  quantity: number
  book: {
    id: string
    title: string
    author: string
    price: number
    discountPrice: number | null
    image: string
    stock: number
    slug: string
  }
}

type WishlistBook = {
  id: string
  title: string
  slug: string
  author: string
  price: number
  discountPrice: number | null
  image: string
  imageUrl?: string
  stock: number
  rating?: number
  category?: { id?: string; name: string; slug: string }
}

interface CartContextType {
  items: CartItem[]
  addItem: (bookId: string, quantity?: number) => Promise<void>
  removeItem: (itemId: string) => void
  updateQuantity: (itemId: string, quantity: number) => void
  clearCart: () => void
  totalItems: number
  totalPrice: number
}

const CartContext = createContext<CartContextType>({
  items: [],
  addItem: async () => {},
  removeItem: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  totalItems: 0,
  totalPrice: 0,
})

function useCart() {
  return useContext(CartContext)
}

interface WishlistContextType {
  items: WishlistBook[]
  isWishlisted: (bookId: string) => boolean
  toggleWishlist: (book: WishlistBook) => boolean
  removeWishlist: (bookId: string) => void
  clearWishlist: () => void
  totalWishlist: number
}

const WishlistContext = createContext<WishlistContextType>({
  items: [],
  isWishlisted: () => false,
  toggleWishlist: () => false,
  removeWishlist: () => {},
  clearWishlist: () => {},
  totalWishlist: 0,
})

function useWishlist() {
  return useContext(WishlistContext)
}

function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      const saved = localStorage.getItem('bookshelf-cart')
      if (saved) return JSON.parse(saved)
    } catch {}
    return []
  })

  useEffect(() => {
    try {
      localStorage.setItem('bookshelf-cart', JSON.stringify(items))
    } catch {}
  }, [items])

  const addItem = useCallback(async (bookId: string, quantity = 1) => {
    try {
      const res = await fetch(`/api/books/${bookId}`)
      if (!res.ok) return
      const book = await res.json()
      setItems(prev => {
        const existing = prev.find(i => i.bookId === bookId)
        if (existing) {
          return prev.map(i => i.bookId === bookId ? { ...i, quantity: i.quantity + quantity } : i)
        }
        return [...prev, {
          id: `item-${Date.now()}`,
          bookId: book.id,
          quantity,
          book: { id: book.id, title: book.title, author: book.author, price: book.price, discountPrice: book.discountPrice, image: book.image, stock: book.stock, slug: book.slug }
        }]
      })
    } catch {}
  }, [])

  const removeItem = useCallback((itemId: string) => {
    setItems(prev => prev.filter(i => i.id !== itemId))
  }, [])

  const updateQuantity = useCallback((itemId: string, quantity: number) => {
    if (quantity < 1) return
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, quantity } : i))
  }, [])

  const clearCart = useCallback(() => setItems([]), [])

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalPrice = items.reduce((sum, i) => sum + (i.book.discountPrice || i.book.price) * i.quantity, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, totalPrice }}>
      {children}
    </CartContext.Provider>
  )
}

/* ─── Toast (simple inline) ─── */
function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WishlistBook[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      const saved = localStorage.getItem('bookshelf-wishlist')
      console.info('[wishlist] stored raw value', saved)
      if (saved) {
        const parsed = JSON.parse(saved)
        console.info('[wishlist] parsed stored value', parsed)
        if (Array.isArray(parsed)) {
          const migrated = parsed
            .reduce<WishlistBook[]>((acc, item: any) => {
              if (typeof item === 'string') {
                acc.push({
                  id: item,
                  title: 'Loading saved book...',
                  slug: item,
                  author: 'Loading author',
                  price: 0,
                  discountPrice: null,
                  image: `https://covers.openlibrary.org/b/title/${encodeURIComponent(item)}-L.jpg`,
                  imageUrl: `https://covers.openlibrary.org/b/title/${encodeURIComponent(item)}-L.jpg`,
                  stock: 1,
                })
                return acc
              }

              if (!item?.id) return acc

              acc.push({
                id: item.id,
                title: item.title || 'Loading saved book...',
                slug: item.slug || item.id,
                author: item.author || 'Loading author',
                price: Number(item.price || 0),
                discountPrice: item.discountPrice === undefined ? null : item.discountPrice,
                image: item.image || item.imageUrl || `https://covers.openlibrary.org/b/title/${encodeURIComponent(item.title || item.id)}-L.jpg`,
                imageUrl: item.imageUrl || item.image || `https://covers.openlibrary.org/b/title/${encodeURIComponent(item.title || item.id)}-L.jpg`,
                stock: Number(item.stock ?? 1),
                rating: item.rating,
                category: item.category,
              })
              return acc
            }, [])
          console.info('[wishlist] migrated stored products', migrated)
          return migrated
        }
      }
    } catch {}
    return []
  })

  useEffect(() => {
    try {
      localStorage.setItem('bookshelf-wishlist', JSON.stringify(items))
      console.info('[wishlist] state persisted', items)
    } catch {}
  }, [items])

  useEffect(() => {
    const incompleteItems = items.filter((item) => item.id && (!item.title || item.title === 'Loading saved book...' || !item.image || !item.price))
    console.info('[wishlist] current state', items)
    console.info('[wishlist] stored ids', items.map((item) => item.id))
    console.info('[wishlist] incomplete products', incompleteItems)
    if (incompleteItems.length === 0) return

    let cancelled = false

    Promise.all(
      incompleteItems.map((item) =>
        fetch(`/api/books/${item.id}`)
          .then((res) => (res.ok ? res.json() : null))
          .catch(() => null)
      )
    ).then((books) => {
      if (cancelled) return
      console.info('[wishlist] hydrated products from API', books)
      const booksBySavedKey = new Map<string, any>()
      books.forEach((book, index) => {
        if (book) booksBySavedKey.set(incompleteItems[index].id, book)
      })
      if (booksBySavedKey.size === 0) return

      setItems((prev) =>
        prev.map((item) => {
          const book = booksBySavedKey.get(item.id)
          if (!book) return item
          return {
            id: book.id,
            title: book.title,
            slug: book.slug,
            author: book.author,
            price: book.price,
            discountPrice: book.discountPrice,
            image: book.image,
            imageUrl: book.imageUrl || book.image,
            stock: book.stock,
            rating: book.rating,
            category: book.category,
          }
        })
      )
    })

    return () => {
      cancelled = true
    }
  }, [items])

  const isWishlisted = useCallback((bookId: string) => items.some((item) => item.id === bookId), [items])

  const toggleWishlist = useCallback((book: WishlistBook) => {
    const exists = items.some((item) => item.id === book.id)
    setItems((prev) => {
      if (exists) return prev.filter((item) => item.id !== book.id)
      return [{
        id: book.id,
        title: book.title,
        slug: book.slug,
        author: book.author,
        price: book.price,
        discountPrice: book.discountPrice,
        image: book.image,
        imageUrl: (book as any).imageUrl || book.image,
        stock: book.stock,
        rating: book.rating,
        category: book.category,
      }, ...prev]
    })
    return !exists
  }, [items])

  const removeWishlist = useCallback((bookId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== bookId))
  }, [])

  const clearWishlist = useCallback(() => setItems([]), [])

  return (
    <WishlistContext.Provider value={{ items, isWishlisted, toggleWishlist, removeWishlist, clearWishlist, totalWishlist: items.length }}>
      {children}
    </WishlistContext.Provider>
  )
}

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className={`fixed bottom-4 right-4 z-[100] px-4 py-3 rounded-lg shadow-lg text-sm font-medium animate-in fade-in slide-in-from-bottom-2 ${type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
      {message}
    </div>
  )
}

/* ─── Navbar ─── */
function WishlistDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, removeWishlist, clearWishlist } = useWishlist()
  const { addItem } = useCart()
  const { navigate } = useRouter()
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  useEffect(() => {
    if (!open) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [open])

  const addWishlistItemToCart = async (book: WishlistBook) => {
    await addItem(book.id, 1)
    setToast({ message: `Added "${book.title}" to cart`, type: 'success' })
  }

  if (!open) return null

  const visibleItems = items.filter((book) => book?.id)
  const isHydrating = visibleItems.some((book) => book.title === 'Loading saved book...')
  console.info('[wishlist] rendered products', visibleItems)

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <button aria-label="Close wishlist" className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="fixed bottom-0 right-0 top-0 z-[110] flex w-full flex-col border-l bg-background shadow-2xl sm:w-[380px] lg:w-[420px]">
        <div className="sticky top-0 z-10 flex flex-shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Heart className="h-5 w-5 fill-primary text-primary" />
              Wishlist
            </h2>
            <p className="text-sm text-muted-foreground">{visibleItems.length} saved {visibleItems.length === 1 ? 'book' : 'books'}</p>
          </div>
          <div className="flex items-center gap-1">
            {visibleItems.length > 0 && (
              <button onClick={clearWishlist} className="hidden h-9 rounded-md border px-3 text-xs font-medium hover:bg-accent sm:inline-flex sm:items-center">
                Clear
              </button>
            )}
            <button onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent transition-colors" aria-label="Close wishlist">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Heart className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold">No saved books yet</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">Tap the heart on any book to build a shortlist for later.</p>
            <button onClick={() => { onClose(); navigate({ page: 'shop' }) }} className="mt-5 h-10 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
              Browse Books
            </button>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5">
              <div className="mb-3 rounded-lg border bg-muted/35 px-3 py-2 text-xs text-muted-foreground">
                {isHydrating ? 'Refreshing saved book details...' : `Rendering ${visibleItems.length} saved ${visibleItems.length === 1 ? 'book' : 'books'}.`}
              </div>
              <div className="space-y-3">
                {visibleItems.map((book) => {
                  const title = book.title || 'Saved book'
                  const author = book.author || 'Unknown author'
                  const image = book.image || book.imageUrl || `https://covers.openlibrary.org/b/title/${encodeURIComponent(title)}-L.jpg`
                  const slug = book.slug || book.id
                  const price = Number(book.discountPrice || book.price || 0)

                  return (
                  <div key={book.id} className="group rounded-xl border border-border bg-card p-2.5 shadow-sm transition-all duration-200 hover:border-primary/30 hover:shadow-md sm:p-3">
                    <div className="flex gap-3">
                      <button onClick={() => { onClose(); navigate({ page: 'book', slug }) }} className="relative h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-border sm:h-28 sm:w-20">
                        <CoverImage src={image} alt={title} className="h-full w-full object-cover" />
                      </button>
                      <div className="min-w-0 flex-1">
                        {book.category && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">{book.category.name}</span>}
                        <button onClick={() => { onClose(); navigate({ page: 'book', slug }) }} className="mt-1 block text-left text-sm font-semibold leading-tight line-clamp-2 hover:text-primary transition-colors">
                          {title}
                        </button>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{author}</p>
                        <p className="mt-2 text-sm font-bold">{price > 0 ? formatCurrency(price) : 'Price unavailable'}</p>
                        <div className="mt-2 flex items-center gap-2 sm:mt-3">
                          <button
                            onClick={() => addWishlistItemToCart(book)}
                            disabled={book.stock === 0}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Add
                          </button>
                          <button onClick={() => removeWishlist(book.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border text-muted-foreground hover:text-destructive transition-colors" aria-label={`Remove ${book.title}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  )
                })}
              </div>
            </div>
            <div className="flex-shrink-0 border-t bg-background/95 p-3 sm:hidden">
              <button onClick={clearWishlist} className="h-9 w-full rounded-md border text-sm font-medium hover:bg-accent transition-colors">
                Clear Wishlist
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}

function CoverImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  priority = false,
  onClick,
}: {
  src: string
  alt: string
  className?: string
  loading?: 'eager' | 'lazy'
  priority?: boolean
  onClick?: () => void
}) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const fallbackSrc = `https://covers.openlibrary.org/b/title/${encodeURIComponent(alt)}-L.jpg`

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-muted via-background to-muted text-muted-foreground">
          <BookOpen className="h-7 w-7 opacity-40" />
          <span className="mt-2 max-w-[80%] text-center text-xs font-medium line-clamp-2">{alt}</span>
          <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/20 to-transparent dark:via-white/5" />
        </div>
      )}
      <img
        src={failed ? fallbackSrc : src}
        alt={alt}
        className={`${className} transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        loading={priority ? 'eager' : loading}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onClick={onClick}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (!failed) {
            setFailed(true)
            setLoaded(false)
          }
        }}
      />
    </>
  )
}

function Navbar() {
  const { route, navigate } = useRouter()
  const { totalItems } = useCart()
  const { totalWishlist } = useWishlist()
  const { data: session } = useSession()
  const { theme, setTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigate({ page: 'shop', search: searchQuery.trim() || undefined })
    setSearchOpen(false)
    setMobileOpen(false)
  }

  return (
    <>
    <header className={`sticky top-0 z-50 w-full transition-all duration-300 ${scrolled ? 'bg-background/80 backdrop-blur-xl border-b shadow-sm' : 'bg-background/50 backdrop-blur-sm border-b border-transparent'}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center gap-2 sm:gap-4">
          <button onClick={() => navigate({ page: 'home' })} className="flex items-center gap-2 hover:opacity-80 transition-opacity shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-xl font-semibold tracking-tight">Bookshelf</span>
          </button>
          <nav className="hidden md:flex items-center gap-1 shrink-0">
            <button onClick={() => navigate({ page: 'home' })} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${route.page === 'home' ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}>
              <HomeIcon className="h-4 w-4" />
              Home
            </button>
            <button onClick={() => navigate({ page: 'shop' })} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${route.page === 'shop' ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}>
              <Store className="h-4 w-4" />
              Shop
            </button>
            {[
              { label: 'Fiction', slug: 'fiction', icon: Feather },
              { label: 'Self Help', slug: 'self-help', icon: HeartHandshake },
              { label: 'Tech', slug: 'technology', icon: Cpu },
              { label: 'Business', slug: 'business', icon: Briefcase },
            ].map((item) => {
              const Icon = item.icon
              const active = route.page === 'shop' && (route as any).category === item.slug
              return (
                <button
                  key={item.slug}
                  onClick={() => navigate({ page: 'shop', category: item.slug })}
                  className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Inline expanding search (desktop) */}
          <form onSubmit={submitSearch} className="hidden md:flex flex-1 items-center justify-end">
            <div className={`flex items-center transition-all duration-300 ease-out ${searchOpen ? 'w-full max-w-xs' : 'w-9'}`}>
              {searchOpen ? (
                <div className="relative w-full">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onBlur={() => { if (!searchQuery) setSearchOpen(false) }}
                    placeholder="Search books, authors..."
                    className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-8 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                  <button type="button" onClick={() => { setSearchQuery(''); setSearchOpen(false) }} className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6 inline-flex items-center justify-center rounded text-muted-foreground hover:text-foreground transition-colors" aria-label="Close search">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setSearchOpen(true)} className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-accent transition-colors" aria-label="Search">
                  <Search className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-accent transition-colors md:hidden" onClick={() => setSearchOpen((v) => !v)} aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <button onClick={() => setWishlistOpen(true)} className="relative h-9 w-9 hidden sm:inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors" aria-label="Wishlist" title="Wishlist">
              <Heart className="h-4 w-4" />
              {totalWishlist > 0 && <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-[10px] font-bold flex items-center justify-center rounded-full bg-primary text-primary-foreground">{totalWishlist}</span>}
            </button>
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-accent transition-colors" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button onClick={() => navigate({ page: 'cart' })} className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-accent relative transition-colors" aria-label="Cart">
              <ShoppingCart className="h-4 w-4" />
              {totalItems > 0 && <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-[10px] font-bold flex items-center justify-center rounded-full bg-primary text-primary-foreground">{totalItems}</span>}
            </button>
            {session?.user ? (
              <>
                <button onClick={() => navigate({ page: 'profile' })} className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-accent transition-colors" aria-label="Profile"><User className="h-4 w-4" /></button>
                <button onClick={() => signOut({ callbackUrl: '/' })} className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <button onClick={() => navigate({ page: 'login' })} className="hidden sm:inline-flex px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors">Sign In</button>
            )}
            <button className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-accent md:hidden transition-colors" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="md:hidden border-t py-3 space-y-1">
            <form onSubmit={submitSearch} className="relative px-1 pb-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books, authors..."
                className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </form>
            {[
              { label: 'Home', page: 'home' as const, icon: HomeIcon },
              { label: 'Shop', page: 'shop' as const, icon: Store },
              { label: 'Cart', page: 'cart' as const, icon: ShoppingCart },
              ...(session?.user
                ? [
                    { label: 'Profile', page: 'profile' as const, icon: User },
                    { label: 'Orders', page: 'orders' as const, icon: Package },
                  ]
                : [{ label: 'Sign In', page: 'login' as const, icon: User }]
              )
            ].map(i => (
              <button key={i.label} className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-md text-sm font-medium hover:bg-accent transition-colors" onClick={() => { navigate({ page: i.page }); setMobileOpen(false) }}>
                <i.icon className="h-4 w-4 text-muted-foreground" />
                {i.label}
              </button>
            ))}
            <div className="grid grid-cols-2 gap-2 px-1 py-2">
              {[
                { label: 'Fiction', slug: 'fiction', icon: Feather },
                { label: 'Self Help', slug: 'self-help', icon: HeartHandshake },
                { label: 'Technology', slug: 'technology', icon: Cpu },
                { label: 'Business', slug: 'business', icon: Briefcase },
              ].map(({ label, slug, icon: Icon }) => (
                <button
                  key={slug}
                  onClick={() => { navigate({ page: 'shop', category: slug }); setMobileOpen(false) }}
                  className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
            <button onClick={() => { setWishlistOpen(true); setMobileOpen(false) }} className="w-full flex items-center justify-between gap-2.5 text-left px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent transition-colors" title="Wishlist">
              <span className="flex items-center gap-2.5">
              <Heart className="h-4 w-4" />
              Wishlist
              </span>
              {totalWishlist > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">{totalWishlist}</span>}
            </button>
            {session?.user && (
              <button className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-md text-sm font-medium hover:bg-accent transition-colors" onClick={() => { setMobileOpen(false); signOut({ callbackUrl: '/' }) }}>
                <LogOut className="h-4 w-4 text-muted-foreground" />
                Logout
              </button>
            )}
          </div>
        )}
      </div>
    </header>
    <WishlistDrawer open={wishlistOpen} onClose={() => setWishlistOpen(false)} />
    </>
  )
}

/* ─── Category icon mapping ─── */
function categoryIcon(slugOrName: string) {
  const key = (slugOrName || '').toLowerCase()
  if (key.includes('non-fiction') || key.includes('non fiction')) return Library
  if (key.includes('fiction')) return Feather
  if (key.includes('tech')) return Cpu
  if (key.includes('science')) return Atom
  if (key.includes('philosoph')) return Brain
  if (key.includes('histor')) return Landmark
  if (key.includes('biograph')) return BookMarked
  if (key.includes('self')) return HeartHandshake
  if (key.includes('financ')) return Wallet
  if (key.includes('business')) return Briefcase
  return LayoutGrid
}

const WHY_CHOOSE_US = [
  { icon: Truck, title: 'Fast Delivery', desc: 'Quick, reliable shipping straight to your doorstep.' },
  { icon: Library, title: 'Quality Collection', desc: 'Thousands of titles handpicked across every genre.' },
  { icon: ShieldCheck, title: 'Secure Checkout', desc: 'Your payments and personal data are always protected.' },
  { icon: Sparkles, title: 'Curated Recommendations', desc: 'Personalized picks based on what you love to read.' },
]

/* ─── Home View ─── */
function HomeView() {
  const { navigate } = useRouter()
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const { data: session } = useSession()
  const [books, setBooks] = useState<any[]>([])
  const [trending, setTrending] = useState<any[]>([])
  const [bestSellers, setBestSellers] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/books?featured=true&limit=8').then(r => r.json()).catch(() => ({ books: [] })),
      fetch('/api/books?sort=rating&order=desc&limit=5').then(r => r.json()).catch(() => ({ books: [] })),
      fetch('/api/books?sort=stock&order=desc&limit=6').then(r => r.json()).catch(() => ({ books: [] })),
      fetch('/api/categories').then(r => r.json()).catch(() => []),
    ]).then(([bd, td, sd, cd]) => {
      setBooks(bd.books || [])
      setTrending(td.books || [])
      setBestSellers(sd.books || [])
      setCategories(Array.isArray(cd) ? cd : [])
    }).finally(() => setLoading(false))
  }, [])

  const handleQuickAdd = async (e: React.MouseEvent, book: any) => {
    e.stopPropagation()
    if (!session?.user) {
      setToast({ message: 'Please sign in to add items to cart', type: 'error' })
      navigate({ page: 'login' })
      return
    }
    await addItem(book.id, 1)
    setToast({ message: `Added "${book.title}" to cart`, type: 'success' })
  }

  const handleWishlist = (e: React.MouseEvent, book: any) => {
    e.stopPropagation()
    const added = toggleWishlist(book)
    setToast({ message: added ? `Saved "${book.title}" to wishlist` : `Removed "${book.title}" from wishlist`, type: 'success' })
  }

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newsletterEmail.trim()) return
    setSubscribed(true)
  }

  const trendingBooks = (trending.length > 0 ? trending : books).slice(0, 5)
  const totalBooks = categories.reduce((sum, cat: any) => sum + (cat._count?.books || 0), 0) || 80
  const heroBooks = (books.length > 0 ? books : trendingBooks).slice(0, 4)

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/10" />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-accent/10 blur-3xl translate-y-1/3 -translate-x-1/4" />
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 backdrop-blur-sm px-3 py-1 text-xs font-medium text-muted-foreground mb-6">
                <Sparkles className="h-3 w-3 text-primary" />
                Curated reads for curious minds
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]">
                Discover Your Next <span className="text-primary">Great Read</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-lg">
                Explore our handpicked collection of books across every genre. From timeless classics to contemporary bestsellers.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={() => navigate({ page: 'shop' })} className="inline-flex items-center gap-2 h-11 px-6 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm">
                  Browse Shop <ArrowRight className="h-4 w-4" />
                </button>
                <button onClick={() => navigate({ page: 'shop' })} className="inline-flex items-center h-11 px-6 rounded-md border border-input bg-background text-sm font-semibold hover:bg-accent transition-colors">
                  View Featured
                </button>
              </div>
              {categories.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground mr-1">Popular:</span>
                  {categories.slice(0, 5).map((cat: any) => {
                    const Icon = categoryIcon(cat.slug || cat.name)
                    return (
                      <button key={cat.id} onClick={() => navigate({ page: 'shop', category: cat.slug })} className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 backdrop-blur-sm px-3 py-1.5 text-xs font-medium hover:bg-accent hover:border-primary/30 transition-colors">
                        <Icon className="h-3 w-3 text-primary" />
                        {cat.name}
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="mt-12 flex items-center gap-6 sm:gap-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><BookOpen className="h-4 w-4" /></div>
                  <div><span className="block text-xl font-bold text-foreground leading-tight">{totalBooks}</span>Books</div>
                </div>
                <div className="h-10 w-px bg-border" />
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><LayoutGrid className="h-4 w-4" /></div>
                  <div><span className="block text-xl font-bold text-foreground leading-tight">8</span>Categories</div>
                </div>
                <div className="h-10 w-px bg-border" />
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Package className="h-4 w-4" /></div>
                  <div><span className="block text-xl font-bold text-foreground leading-tight">Free</span>Shipping</div>
                </div>
              </div>
            </div>

            {/* Decorative visual */}
            <div className="hidden lg:flex items-center justify-center relative h-full min-h-[360px]">
              <div className="absolute w-72 h-72 rounded-full bg-primary/10 blur-2xl" />
              <div className="relative grid grid-cols-2 gap-4 -rotate-3">
                <div className="space-y-4 translate-y-6">
                  {(heroBooks[0] || books[0]) && (
                    <div className="relative aspect-[2/3] w-36 overflow-hidden rounded-xl border bg-card shadow-2xl ring-1 ring-white/10 animate-float">
                      <CoverImage src={(heroBooks[0] || books[0]).image} alt={(heroBooks[0] || books[0]).title} priority className="h-full w-full object-cover" />
                    </div>
                  )}
                  {(heroBooks[1] || books[1]) && (
                    <div className="relative aspect-[2/3] w-36 overflow-hidden rounded-xl border bg-card shadow-2xl ring-1 ring-white/10 animate-float-delayed">
                      <CoverImage src={(heroBooks[1] || books[1]).image} alt={(heroBooks[1] || books[1]).title} priority className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
                <div className="space-y-4 -translate-y-6">
                  {(heroBooks[2] || books[2]) && (
                    <div className="relative aspect-[2/3] w-36 overflow-hidden rounded-xl border bg-card shadow-2xl ring-1 ring-white/10 animate-float-slow">
                      <CoverImage src={(heroBooks[2] || books[2]).image} alt={(heroBooks[2] || books[2]).title} priority className="h-full w-full object-cover" />
                    </div>
                  )}
                  {(heroBooks[3] || books[3]) && (
                    <div className="relative aspect-[2/3] w-36 overflow-hidden rounded-xl border bg-card shadow-2xl ring-1 ring-white/10 animate-float">
                      <CoverImage src={(heroBooks[3] || books[3]).image} alt={(heroBooks[3] || books[3]).title} priority className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Books */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Featured Books</h2>
            <p className="text-muted-foreground mt-1">Handpicked recommendations for you</p>
          </div>
          <button onClick={() => navigate({ page: 'shop' })} className="inline-flex items-center gap-2 h-9 px-4 rounded-md border text-sm font-medium hover:bg-accent transition-colors shrink-0">
            View All <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {loading ? (
          <div className="flex gap-4 sm:gap-5 overflow-x-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shrink-0 w-[150px] sm:w-[190px] aspect-[2/3] rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="text-center py-12 rounded-xl border border-dashed">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <h3 className="text-lg font-semibold">No featured books yet</h3>
            <p className="text-sm text-muted-foreground mt-1">Check back soon for handpicked picks.</p>
          </div>
        ) : (
          <div className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {books.map((book: any) => {
              const hasDiscount = book.discountPrice && book.discountPrice < book.price
              return (
                <div key={book.id} className="group cursor-pointer shrink-0 w-[165px] sm:w-[205px] snap-start rounded-2xl border bg-card/95 p-3 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl" onClick={() => navigate({ page: 'book', slug: book.slug })}>
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted mb-3 shadow-inner ring-1 ring-border/70">
                    <CoverImage src={book.image} alt={book.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    {hasDiscount && (
                      <span className="absolute top-2 left-2 rounded-full bg-destructive px-2 py-1 text-[10px] font-bold text-white shadow">
                        -{Math.round(((book.price - book.discountPrice) / book.price) * 100)}%
                      </span>
                    )}
                    {typeof book.rating === 'number' && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-[10px] font-bold shadow backdrop-blur">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {book.rating.toFixed(1)}
                      </span>
                    )}
                    {book.stock === 0 && (
                      <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                        <span className="text-xs font-medium bg-background px-2.5 py-1 rounded-full">Out of Stock</span>
                      </div>
                    )}
                    <button
                      onClick={(e) => handleQuickAdd(e, book)}
                      disabled={book.stock === 0}
                      aria-label={`Add ${book.title} to cart`}
                      title="Quick add to cart"
                      className="absolute bottom-2 right-2 h-9 w-9 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all disabled:hidden"
                    >
                      <ShoppingCart className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => handleWishlist(e, book)}
                      aria-label={isWishlisted(book.id) ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`}
                      title={isWishlisted(book.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                      className="absolute bottom-2 left-2 h-9 w-9 rounded-full bg-background/95 text-foreground shadow-lg flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:text-primary"
                    >
                      <Heart className={`h-4 w-4 ${isWishlisted(book.id) ? 'fill-primary text-primary' : ''}`} />
                    </button>
                  </div>
                  {book.category && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">{book.category.name}</span>}
                  <h3 className="text-sm font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors mt-2">{book.title}</h3>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{book.author}</p>
                  {typeof book.rating === 'number' && (
                    <div className="flex items-center gap-0.5 mt-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3 w-3 ${i < Math.round(book.rating) ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted'}`} />
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="text-base font-bold">{formatCurrency(book.discountPrice || book.price)}</span>
                      {hasDiscount && <span className="text-xs text-muted-foreground line-through">{formatCurrency(book.price)}</span>}
                    </div>
                    <span className="text-[10px] font-medium text-green-600 dark:text-green-400">In stock</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="border-t bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Best Sellers</h2>
                <p className="text-muted-foreground mt-1">Reader favorites with strong availability.</p>
              </div>
              <button onClick={() => navigate({ page: 'shop' })} className="inline-flex items-center gap-2 h-9 px-4 rounded-md border bg-background text-sm font-medium hover:bg-accent transition-colors shrink-0">
                Shop best sellers <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {bestSellers.map((book: any, index: number) => (
                <button key={book.id} onClick={() => navigate({ page: 'book', slug: book.slug })} className="group flex gap-4 rounded-xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                  <div className="relative shrink-0">
                    <div className="relative h-32 w-20 overflow-hidden rounded-lg ring-1 ring-border">
                      <CoverImage src={book.image} alt={book.title} className="h-full w-full object-cover" />
                    </div>
                    <span className="absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow">#{index + 1}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    {book.category && <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{book.category.name}</p>}
                    <h3 className="mt-1 line-clamp-2 font-semibold group-hover:text-primary transition-colors">{book.title}</h3>
                    <p className="text-sm text-muted-foreground">{book.author}</p>
                    <div className="mt-2 flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-medium">{book.rating?.toFixed?.(1) || book.rating}</span>
                      <span className="text-xs text-muted-foreground">Stock {book.stock}</span>
                    </div>
                    <p className="mt-2 font-bold">{formatCurrency(book.discountPrice || book.price)}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t">
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Browse Categories</h2>
          <p className="text-muted-foreground mt-1">Find your next read by genre</p>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-24 rounded-lg bg-muted animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.map((cat: any) => {
              const Icon = categoryIcon(cat.slug || cat.name)
              return (
                <button key={cat.id} onClick={() => navigate({ page: 'shop', category: cat.slug })} className="group flex items-start justify-between gap-2 p-5 rounded-xl border bg-card text-left transition-all hover:shadow-md hover:-translate-y-0.5 hover:border-primary/30">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm">{cat.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1">{cat._count?.books || 0} {(cat._count?.books || 0) === 1 ? 'book' : 'books'}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Why Choose Us */}
      <section className="border-t bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight">Why Choose Bookshelf</h2>
            <p className="text-muted-foreground mt-1">The little things that make a big difference</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_US.map(item => (
              <div key={item.title} className="rounded-xl border bg-card p-6 text-center transition-shadow hover:shadow-sm">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Books */}
      {trendingBooks.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Trending This Week</h2>
              <p className="text-muted-foreground mt-1">What other readers are loving right now</p>
            </div>
            <button onClick={() => navigate({ page: 'shop' })} className="inline-flex items-center gap-2 h-9 px-4 rounded-md border text-sm font-medium hover:bg-accent transition-colors shrink-0">
              View All <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="aspect-[2/3] rounded-xl bg-muted animate-pulse" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
              {trendingBooks.map((book: any) => (
                <div key={book.id} className="group cursor-pointer" onClick={() => navigate({ page: 'book', slug: book.slug })}>
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted mb-3 shadow-sm ring-1 ring-border">
                    <CoverImage src={book.image} alt={book.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black shadow">
                        <BookOpen className="h-3.5 w-3.5" /> View Details
                      </span>
                    </div>
                    {typeof book.rating === 'number' && (
                      <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-background/90 backdrop-blur-sm px-2 py-1 text-[10px] font-bold shadow-sm">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {book.rating.toFixed(1)}
                      </div>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors">{book.title}</h3>
                  <p className="text-xs text-muted-foreground">{book.author}</p>
                  <span className="text-sm font-bold mt-1 inline-block">{formatCurrency(book.discountPrice || book.price)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Newsletter */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-accent/10 px-6 py-12 sm:px-16 sm:py-16 text-center">
          <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />
          <div className="relative mx-auto max-w-xl">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Never miss your next great read.</h2>
            <p className="text-muted-foreground mt-3">Subscribe to get new arrivals, curated picks, and exclusive offers straight to your inbox.</p>
            {subscribed ? (
              <div className="mt-6 inline-flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-medium text-green-700 dark:border-green-900/40 dark:bg-green-900/20 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" /> Thanks for subscribing! Watch your inbox.
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="mt-6 flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={newsletterEmail}
                    onChange={e => setNewsletterEmail(e.target.value)}
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <button type="submit" className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm">
                  Subscribe <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

/* ─── Shop View ─── */
function ShopView() {
  const { route, navigate } = useRouter()
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const { data: session } = useSession()
  const [books, setBooks] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [search, setSearch] = useState((route as any).search || '')
  const [selectedCat, setSelectedCat] = useState((route as any).category || '')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalBooks, setTotalBooks] = useState(0)
  const [fetchedKey, setFetchedKey] = useState('')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const key = `${search}-${selectedCat}-${sortBy}-${sortOrder}-${minPrice}-${maxPrice}-${page}`
  const loading = fetchedKey !== key

  useEffect(() => { fetch('/api/categories').then(r => r.json()).then(d => setCategories(Array.isArray(d) ? d : [])).catch(() => {}) }, [])

  useEffect(() => {
    setSearch((route as any).search || '')
    setSelectedCat((route as any).category || '')
    setPage(1)
  }, [route])

  useEffect(() => {
    const p = new URLSearchParams()
    if (search) p.set('search', search)
    if (selectedCat) p.set('category', selectedCat)
    if (minPrice) p.set('minPrice', minPrice)
    if (maxPrice) p.set('maxPrice', maxPrice)
    p.set('sort', sortBy)
    p.set('order', sortOrder)
    p.set('page', page.toString())
    p.set('limit', '12')
    fetch(`/api/books?${p}`)
      .then(r => r.json())
      .then(d => { setBooks(d.books || []); setTotalPages(d.pagination?.totalPages || 1); setTotalBooks(d.pagination?.total || 0); setFetchedKey(key) })
      .catch(() => { setBooks([]); setFetchedKey(key) })
  }, [search, selectedCat, sortBy, sortOrder, minPrice, maxPrice, page, key])

  const handleQuickAdd = async (e: React.MouseEvent, book: any) => {
    e.stopPropagation()
    if (!session?.user) {
      setToast({ message: 'Please sign in to add items to cart', type: 'error' })
      navigate({ page: 'login' })
      return
    }
    await addItem(book.id, 1)
    setToast({ message: `Added "${book.title}" to cart`, type: 'success' })
  }

  const handleWishlist = (e: React.MouseEvent, book: any) => {
    e.stopPropagation()
    const added = toggleWishlist(book)
    setToast({ message: added ? `Saved "${book.title}" to wishlist` : `Removed "${book.title}" from wishlist`, type: 'success' })
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedCat('')
    setMinPrice('')
    setMaxPrice('')
    setSortBy('createdAt')
    setSortOrder('desc')
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Shop</h1>
        <p className="text-muted-foreground mt-1.5">Search, filter, and sort the full Bookshelf collection.</p>
      </div>
      <div className="rounded-xl border bg-card p-4 mb-6 shadow-sm">
        <form onSubmit={e => { e.preventDefault(); setPage(1) }} className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search title, author, or description..." className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
          </div>
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <select value={selectedCat} onChange={e => { setSelectedCat(e.target.value); setPage(1) }} className="h-10 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm">
              <option value="">All Categories</option>
              {categories.map((c: any) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input value={minPrice} onChange={e => { setMinPrice(e.target.value); setPage(1) }} type="number" min="0" step="1" placeholder="Min ₹" className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
            <input value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1) }} type="number" min="0" step="1" placeholder="Max ₹" className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
          </div>
          <button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
            <Search className="h-4 w-4" /> Search
          </button>
        </form>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <select value={sortBy} onChange={e => { setSortBy(e.target.value); setPage(1) }} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
              <option value="createdAt">Sort: Newest</option>
              <option value="price">Sort: Price</option>
              <option value="rating">Sort: Rating</option>
              <option value="title">Sort: Title</option>
            </select>
            <select value={sortOrder} onChange={e => { setSortOrder(e.target.value); setPage(1) }} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
              <option value="desc">High to low</option>
              <option value="asc">Low to high</option>
            </select>
            <button type="button" onClick={clearFilters} className="h-9 rounded-md border px-3 text-sm font-medium hover:bg-accent transition-colors">Clear</button>
          </div>
          <p className="text-sm text-muted-foreground">{loading ? 'Loading books...' : `${totalBooks} books found`}</p>
        </div>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
      ) : books.length === 0 ? (
        <div className="text-center py-20 rounded-xl border border-dashed">
          <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
          <h3 className="text-lg font-semibold">No books found</h3>
          <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or filters.</p>
          <button onClick={clearFilters} className="mt-4 h-9 px-4 rounded-md border text-sm font-medium hover:bg-accent transition-colors">Clear Filters</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {books.map((book: any) => {
              const hasDiscount = book.discountPrice && book.discountPrice < book.price
              return (
                <div key={book.id} className="group cursor-pointer rounded-2xl border bg-card/95 p-3 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl" onClick={() => navigate({ page: 'book', slug: book.slug })}>
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted mb-3 shadow-inner ring-1 ring-border/70">
                    <CoverImage src={book.image} alt={book.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    {hasDiscount && (
                      <span className="absolute top-2 left-2 rounded-full bg-destructive px-2 py-1 text-[10px] font-bold text-white shadow">
                        -{Math.round(((book.price - book.discountPrice) / book.price) * 100)}%
                      </span>
                    )}
                    {typeof book.rating === 'number' && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-[10px] font-bold shadow backdrop-blur">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {book.rating.toFixed(1)}
                      </span>
                    )}
                    {book.stock === 0 && (
                      <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                        <span className="text-xs font-medium bg-background px-2.5 py-1 rounded-full">Out of Stock</span>
                      </div>
                    )}
                    <button
                      onClick={(e) => handleQuickAdd(e, book)}
                      disabled={book.stock === 0}
                      aria-label={`Add ${book.title} to cart`}
                      className="absolute bottom-2 right-2 h-9 w-9 rounded-full bg-primary text-primary-foreground shadow-md flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all disabled:hidden"
                    >
                      <ShoppingCart className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => handleWishlist(e, book)}
                      aria-label={isWishlisted(book.id) ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`}
                      title={isWishlisted(book.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                      className="absolute bottom-2 left-2 h-9 w-9 rounded-full bg-background/95 text-foreground shadow-lg flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:text-primary"
                    >
                      <Heart className={`h-4 w-4 ${isWishlisted(book.id) ? 'fill-primary text-primary' : ''}`} />
                    </button>
                  </div>
                  {book.category && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">{book.category.name}</span>}
                  <h3 className="text-sm font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors mt-2">{book.title}</h3>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{book.author}</p>
                  {typeof book.rating === 'number' && (
                    <div className="flex items-center gap-0.5 mt-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3 w-3 ${i < Math.round(book.rating) ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted'}`} />
                      ))}
                      <span className="ml-1 text-xs text-muted-foreground">{book.rating.toFixed(1)}</span>
                    </div>
                  )}
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="text-base font-bold">{formatCurrency(book.discountPrice || book.price)}</span>
                      {hasDiscount && <span className="text-xs text-muted-foreground line-through">{formatCurrency(book.price)}</span>}
                    </div>
                    <span className={`text-[10px] font-medium ${book.stock > 0 ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}>{book.stock > 0 ? 'In stock' : 'Sold out'}</span>
                  </div>
                </div>
              )
            })}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border text-sm font-medium hover:bg-accent disabled:opacity-50 transition-colors">
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-sm text-muted-foreground px-3">Page {page} of {totalPages}</span>
              <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border text-sm font-medium hover:bg-accent disabled:opacity-50 transition-colors">
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* ─── Book Detail View ─── */
function BookDetailView() {
  const { route, navigate, goBack } = useRouter()
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const { data: session } = useSession()
  const slug = (route as any).slug as string
  const [book, setBook] = useState<any>(null)
  const [related, setRelated] = useState<any[]>([])
  const [fetchedSlug, setFetchedSlug] = useState<string | null>(null)
  const loading = fetchedSlug !== slug
  const [qty, setQty] = useState(1)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    fetch(`/api/books/${slug}`)
      .then(r => { if (!r.ok) throw new Error('Not found'); return r.json() })
      .then(data => {
        if (cancelled) return
        setBook(data)
        setFetchedSlug(slug)
        if (data.category?.slug) {
          fetch(`/api/books?category=${data.category.slug}&limit=4`)
            .then(r => r.json())
            .then(d => { if (!cancelled) setRelated((d.books || []).filter((b: any) => b.id !== data.id)) })
            .catch(() => {})
        }
      })
      .catch(() => { if (!cancelled) { setBook(null); setFetchedSlug(slug) } })
    return () => { cancelled = true }
  }, [slug])

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>

  if (!book) return (
    <div className="mx-auto max-w-7xl px-4 py-20 text-center">
      <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
      <h2 className="text-xl font-semibold">Book not found</h2>
      <button onClick={() => navigate({ page: 'shop' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Browse Shop</button>
    </div>
  )

  const effectivePrice = book.discountPrice || book.price
  const hasDiscount = book.discountPrice && book.discountPrice < book.price
  const reviewCount = Math.max(24, Math.round((book.rating || 4.5) * 87))
  const specs = [
    { label: 'Format', value: 'Paperback' },
    { label: 'Language', value: 'English' },
    { label: 'Category', value: book.category?.name || 'Books' },
    { label: 'Availability', value: book.stock > 0 ? 'In stock' : 'Out of stock' },
  ]

  const handleAddToCart = async () => {
    if (!session?.user) {
      setToast({ message: 'Please sign in to add items to cart', type: 'error' })
      navigate({ page: 'login' })
      return
    }
    await addItem(book.id, qty)
    setToast({ message: `Added "${book.title}" to cart`, type: 'success' })
  }

  const handleWishlist = () => {
    const added = toggleWishlist(book)
    setToast({ message: added ? `Saved "${book.title}" to wishlist` : `Removed "${book.title}" from wishlist`, type: 'success' })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <button onClick={goBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <div className="grid gap-8 lg:grid-cols-[minmax(280px,420px)_1fr] lg:gap-16">
        <div>
          <div className="sticky top-24">
            <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted shadow-xl ring-1 ring-border">
              <CoverImage src={book.image} alt={book.title} priority className="h-full w-full object-cover" />
              {hasDiscount && (
                <span className="absolute top-4 left-4 bg-destructive text-white text-sm font-bold px-2 py-1 rounded">-{Math.round(((book.price - book.discountPrice) / book.price) * 100)}% OFF</span>
              )}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
              {[{ icon: Truck, label: 'Fast delivery' }, { icon: ShieldCheck, label: 'Secure checkout' }, { icon: CheckCircle2, label: 'Quality copy' }].map((item) => (
                <div key={item.label} className="rounded-lg border bg-card p-3">
                  <item.icon className="mx-auto mb-1 h-4 w-4 text-primary" />
                  {item.label}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col">
          {book.category && (
            <Badge variant="secondary" className="w-fit mb-3 font-medium">{book.category.name}</Badge>
          )}
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{book.title}</h1>
          <p className="text-lg text-muted-foreground mt-2">by {book.author}</p>
          {typeof book.rating === 'number' && (
            <div className="flex items-center gap-1 mt-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`h-4 w-4 ${i < Math.round(book.rating) ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted'}`} />
              ))}
              <span className="text-sm text-muted-foreground ml-1.5">{book.rating.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">({reviewCount} reviews)</span>
            </div>
          )}
          <div className="flex items-baseline gap-3 mt-6">
            <span className="text-3xl font-bold">{formatCurrency(effectivePrice)}</span>
            {hasDiscount && <span className="text-lg text-muted-foreground line-through">{formatCurrency(book.price)}</span>}
          </div>
          <div className="mt-4">
            {book.stock > 10 ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400 font-medium">
                <CheckCircle2 className="h-4 w-4" /> In Stock
              </span>
            ) : book.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400 font-medium">
                <AlertCircle className="h-4 w-4" /> Only {book.stock} left
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400 font-medium">
                <AlertCircle className="h-4 w-4" /> Out of Stock
              </span>
            )}
          </div>
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Description</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{book.description}</p>
          </div>
          <div className="mt-6 pt-6 border-t flex items-center gap-3">
            <div className="flex items-center border rounded-lg">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="h-10 w-10 flex items-center justify-center hover:bg-accent transition-colors disabled:opacity-40" disabled={qty <= 1}>
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium">{qty}</span>
              <button onClick={() => setQty(Math.min(book.stock, qty + 1))} className="h-10 w-10 flex items-center justify-center hover:bg-accent transition-colors disabled:opacity-40" disabled={qty >= book.stock}>
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <button onClick={handleAddToCart} disabled={book.stock === 0} className="flex-1 h-10 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors shadow-sm">
              <ShoppingCart className="h-4 w-4" />
              {book.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button onClick={handleWishlist} className="h-10 rounded-md border px-4 text-sm font-medium hover:bg-accent flex items-center justify-center gap-2 transition-colors">
              <Heart className={`h-4 w-4 ${isWishlisted(book.id) ? 'fill-primary text-primary' : ''}`} />
              {isWishlisted(book.id) ? 'Saved' : 'Wishlist'}
            </button>
          </div>
        </div>
      </div>
      <div className="mt-16 grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border bg-card p-6 lg:col-span-2">
          <h2 className="text-xl font-bold tracking-tight">About the Author</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {book.author} is the credited author of {book.title}. This edition is part of Bookshelf&apos;s curated catalog, selected for readers who want trusted, widely read books with lasting value.
          </p>
        </section>
        <section className="rounded-xl border bg-card p-6">
          <h2 className="text-xl font-bold tracking-tight">Specifications</h2>
          <dl className="mt-4 space-y-3">
            {specs.map((spec) => (
              <div key={spec.label} className="flex items-center justify-between gap-4 text-sm">
                <dt className="text-muted-foreground">{spec.label}</dt>
                <dd className="font-medium text-right">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-xl border bg-card p-6 lg:col-span-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Customer Reviews</h2>
              <p className="text-sm text-muted-foreground mt-1">A polished preview of reader sentiment for this title.</p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-semibold">{book.rating?.toFixed?.(1) || book.rating}</span>
              <span className="text-sm text-muted-foreground">{reviewCount} ratings</span>
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ['Beautiful edition', 'Clean print quality, sturdy cover, and a book worth keeping on the shelf.'],
              ['Worth the hype', 'Arrived quickly and matched the description. The story still feels fresh.'],
              ['Great gift pick', 'Bought this for a friend and the presentation felt premium for the price.'],
            ].map(([title, body]) => (
              <div key={title} className="rounded-lg border bg-background p-4">
                <div className="mb-2 flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
                </div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      {related.length > 0 && (
        <div className="mt-16 pt-12 border-t">
          <h2 className="text-2xl font-bold tracking-tight mb-6">Related Books</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {related.map((b: any) => (
              <div key={b.id} className="group cursor-pointer rounded-lg border border-transparent hover:border-border hover:shadow-md transition-all p-2 -m-2" onClick={() => navigate({ page: 'book', slug: b.slug })}>
                <div className="aspect-[2/3] overflow-hidden rounded-lg bg-muted mb-3">
                  <CoverImage src={b.image} alt={b.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <h3 className="text-sm font-semibold line-clamp-2">{b.title}</h3>
                <p className="text-xs text-muted-foreground">{b.author}</p>
                <span className="text-sm font-bold">{formatCurrency(b.discountPrice || b.price)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Cart View ─── */
function CartView() {
  const { navigate, goBack } = useRouter()
  const { items, removeItem, updateQuantity, totalPrice, totalItems } = useCart()

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <button onClick={goBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <h1 className="text-3xl font-bold tracking-tight mb-8">Shopping Cart</h1>
      {items.length === 0 ? (
        <div className="text-center py-20 rounded-xl border border-dashed">
          <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
          <p className="text-lg font-semibold">Your cart is empty</p>
          <p className="text-sm text-muted-foreground mt-1">Looks like you haven&apos;t added any books yet.</p>
          <button onClick={() => navigate({ page: 'shop' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Browse Shop</button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map(item => {
              const p = item.book.discountPrice || item.book.price
              return (
                <div key={item.id} className="flex gap-4 p-4 rounded-xl border bg-card transition-shadow hover:shadow-sm">
                  <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-md ring-1 ring-border cursor-pointer" onClick={() => navigate({ page: 'book', slug: item.book.slug })}>
                    <CoverImage src={item.book.image} alt={item.book.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{item.book.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.book.author}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <button onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))} className="h-7 w-7 flex items-center justify-center rounded border hover:bg-accent transition-colors disabled:opacity-40" disabled={item.quantity <= 1}>
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="h-7 w-7 flex items-center justify-center rounded border hover:bg-accent transition-colors disabled:opacity-40" disabled={item.quantity >= item.book.stock}>
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <span className="font-semibold">{formatCurrency(p * item.quantity)}</span>
                    <button onClick={() => removeItem(item.id)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="rounded-xl border bg-card p-6 h-fit sticky top-24">
            <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Items ({totalItems})</span><span>{formatCurrency(totalPrice)}</span></div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600 dark:text-green-400 font-medium">Free</span>
              </div>
              <div className="border-t pt-3"><div className="flex justify-between font-semibold text-lg"><span>Total</span><span>{formatCurrency(totalPrice)}</span></div></div>
              <button onClick={() => navigate({ page: 'checkout' })} className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm">Proceed to Checkout</button>
              <button onClick={() => navigate({ page: 'shop' })} className="w-full h-10 rounded-md border text-sm font-medium hover:bg-accent transition-colors">Continue Shopping</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Auth View ─── */
function AuthView() {
  const { route, navigate } = useRouter()
  const isRegister = route.page === 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { data: session } = useSession()

  useEffect(() => { if (session?.user) navigate({ page: 'home' }) }, [session, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (isRegister) {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password })
        })
        const data = await res.json()
        if (!res.ok) { setError(data.error || 'Registration failed'); return }
        // Auto sign in after register
      }
      const { signIn } = await import('next-auth/react')
      const result = await signIn('credentials', { email, password, customerLogin: 'true', redirect: false })
      if (result?.error) setError('Invalid email or password')
    } catch { setError('Something went wrong') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Welcome to Bookshelf</h2>
          <p className="text-muted-foreground text-sm mt-1">{isRegister ? 'Create an account' : 'Sign in to your account'}</p>
        </div>
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input value={name} onChange={e => setName(e.target.value)} required className="flex h-10 w-full rounded-md border border-input bg-transparent pl-9 pr-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" placeholder="Your name" />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={email} onChange={e => setEmail(e.target.value)} type="email" required className="flex h-10 w-full rounded-md border border-input bg-transparent pl-9 pr-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" placeholder="you@example.com" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={password} onChange={e => setPassword(e.target.value)} type="password" required minLength={6} className="flex h-10 w-full rounded-md border border-input bg-transparent pl-9 pr-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" placeholder="At least 6 characters" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm">
            {loading ? 'Loading...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>
        <div className="mt-4 text-center">
          <button onClick={() => navigate({ page: isRegister ? 'login' : 'register' })} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
          </button>
        </div>
        <div className="mt-6 p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
          <p className="font-medium mb-1">Demo Accounts:</p>
          <p>Customer: customer@example.com / customer123</p>
        </div>
      </div>
    </div>
  )
}

/* ─── Profile View ─── */
function ProfileView() {
  const { navigate, goBack } = useRouter()
  const { data: session } = useSession()

  if (!session?.user) return (
    <div className="text-center py-20">
      <h2 className="text-xl font-semibold">Please sign in</h2>
      <button onClick={() => navigate({ page: 'login' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Sign In</button>
    </div>
  )

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <button onClick={goBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <h1 className="text-3xl font-bold tracking-tight mb-8">Profile</h1>
      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">{(session.user.name || 'U')[0].toUpperCase()}</div>
          <div><h2 className="text-xl font-semibold">{session.user.name}</h2><p className="text-sm text-muted-foreground">{session.user.email}</p></div>
        </div>
        <div className="border-t pt-4 space-y-2">
          <button onClick={() => navigate({ page: 'orders' })} className="w-full h-10 rounded-md border text-sm font-medium hover:bg-accent text-left px-4 transition-colors flex items-center gap-2">
            <Package className="h-4 w-4 text-muted-foreground" /> My Orders
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── Orders View ─── */
function OrdersView() {
  const { navigate, goBack } = useRouter()
  const { data: session } = useSession()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session?.user) return
    fetch('/api/orders').then(r => r.json()).then(setOrders).catch(() => {}).finally(() => setLoading(false))
  }, [session])

  if (!session?.user) return (
    <div className="text-center py-20">
      <h2 className="text-xl font-semibold">Please sign in</h2>
      <button onClick={() => navigate({ page: 'login' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Sign In</button>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <button onClick={goBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <h1 className="text-3xl font-bold tracking-tight mb-8">My Orders</h1>
      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 rounded-xl border border-dashed">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
          <p className="text-lg font-semibold">No orders yet</p>
          <p className="text-sm text-muted-foreground mt-1">Your past orders will show up here.</p>
          <button onClick={() => navigate({ page: 'shop' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Browse Shop</button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o: any) => (
            <div key={o.id} className="p-5 rounded-xl border bg-card transition-shadow hover:shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Package className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-mono text-muted-foreground">Order #{o.id.slice(-8)}</p>
                    <p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground">Payment: {o.paymentMethod || 'COD'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className={`border-transparent capitalize ${orderStatusStyles(o.status)}`}>{o.status}</Badge>
                  <span className="font-semibold">{formatCurrency(o.total)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Checkout View ─── */
function CheckoutView() {
  const { navigate, goBack } = useRouter()
  const { items, totalPrice, clearCart } = useCart()
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('COD')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session?.user) { navigate({ page: 'login' }); return }
    if (items.length === 0) { setError('Cart is empty'); return }
    const form = e.target as HTMLFormElement
    const fd = new FormData(form)
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: fd.get('address'), city: fd.get('city'),
          state: fd.get('state'), zip: fd.get('zip'), country: fd.get('country'),
          paymentMethod,
          items: items.map((item) => ({ bookId: item.bookId, quantity: item.quantity }))
        })
      })
      if (!res.ok) { const d = await res.json(); setError(d.error || 'Failed'); return }
      const order = await res.json()
      await clearCart()
      window.location.href = `/order/success/${order.id}`
    } catch { setError('Something went wrong') }
    finally { setLoading(false) }
  }

  if (!session?.user) return (
    <div className="mx-auto max-w-7xl px-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Please sign in</h2>
      <button onClick={() => navigate({ page: 'login' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Sign In</button>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <button onClick={goBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <h1 className="text-3xl font-bold tracking-tight mb-8">Checkout</h1>
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      <div className="grid lg:grid-cols-3 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border bg-card p-4 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> Shipping Address</h2>
            <div><label className="text-sm font-medium">Address</label><input name="address" required className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm mt-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-sm font-medium">City</label><input name="city" required className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm mt-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" /></div>
              <div><label className="text-sm font-medium">State</label><input name="state" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm mt-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-sm font-medium">ZIP</label><input name="zip" required className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm mt-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" /></div>
              <div><label className="text-sm font-medium">Country</label><input name="country" required className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm mt-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" /></div>
            </div>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <h2 className="text-base font-semibold mb-3 flex items-center gap-2"><CreditCard className="h-4 w-4 text-muted-foreground" /> Payment Method</h2>
            <label className="flex items-center gap-2 text-sm rounded-lg border p-3 cursor-pointer hover:bg-accent/50 transition-colors">
              <input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
              Cash On Delivery (COD)
            </label>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <h2 className="text-base font-semibold mb-2 flex items-center gap-2"><ClipboardList className="h-4 w-4 text-muted-foreground" /> Review Order</h2>
            <p className="text-sm text-muted-foreground">{items.length} {items.length === 1 ? 'item' : 'items'} · Payment: {paymentMethod}</p>
          </div>
          <button type="submit" disabled={loading} className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center gap-2">
            <CreditCard className="h-4 w-4" /> {loading ? 'Placing Order...' : 'Place Order'}
          </button>
        </form>
        <div className="rounded-xl border bg-card p-6 h-fit sticky top-24">
          <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
          <div className="space-y-3">
            {items.map(item => <div key={item.id} className="flex justify-between text-sm"><span className="line-clamp-1">{item.book.title} x{item.quantity}</span><span>{formatCurrency((item.book.discountPrice || item.book.price) * item.quantity)}</span></div>)}
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Payment</span><span>{paymentMethod}</span></div>
            <div className="border-t pt-3"><div className="flex justify-between font-semibold"><span>Total</span><span>{formatCurrency(totalPrice)}</span></div></div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Admin View ─── */
function AdminView() {
  const { navigate, goBack } = useRouter()
  const { data: session } = useSession()
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/stats')
      .then(r => { if (!r.ok) throw new Error('Unauthorized'); return r.json() })
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (!session?.user || String((session.user as any).role).toUpperCase() !== 'ADMIN') return (
    <div className="mx-auto max-w-7xl px-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Access Denied</h2>
      <p className="text-muted-foreground mt-2">You need admin privileges.</p>
      <button onClick={() => navigate({ page: 'home' })} className="mt-4 h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">Go Home</button>
    </div>
  )

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>

  const statCards = stats ? [
    { title: 'Total Books', value: stats.totalBooks, icon: Library, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
    { title: 'Total Orders', value: stats.totalOrders, icon: Package, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/30' },
    { title: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/30' },
    { title: 'Revenue', value: formatCurrency(stats.totalRevenue || 0), icon: DollarSign, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-950/30' },
  ] : []

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <button onClick={goBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </button>
      <h1 className="text-3xl font-bold tracking-tight mb-8">Admin Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(s => (
          <div key={s.title} className="rounded-xl border bg-card p-5 hover:shadow-sm transition-shadow">
            <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </div>
            <p className="text-sm text-muted-foreground">{s.title}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>
      {stats?.recentOrders?.length > 0 && (
        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><ClipboardList className="h-4 w-4 text-muted-foreground" /> Recent Orders</h2>
          <div className="space-y-3">
            {stats.recentOrders.map((o: any) => (
              <div key={o.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div><p className="text-sm font-mono">#{o.id.slice(-8)}</p><p className="text-xs text-muted-foreground">{o.user?.name || o.user?.email}</p></div>
                <div className="flex items-center gap-3">
                  <Badge className={`border-transparent capitalize ${orderStatusStyles(o.status)}`}>{o.status}</Badge>
                  <span className="font-medium text-sm">{formatCurrency(o.total)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Footer ─── */
function Footer() {
  const { navigate } = useRouter()
  return (
    <footer className="mt-auto border-t bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10 grid gap-3 rounded-2xl border bg-card/80 p-4 shadow-sm sm:grid-cols-3">
          {[
            { icon: Truck, title: 'Fast Delivery', desc: 'Quick dispatch across India' },
            { icon: ShieldCheck, title: 'Secure Checkout', desc: 'Protected payments and COD' },
            { icon: Sparkles, title: 'Curated Picks', desc: 'Bestsellers worth shelving' },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-xl px-2 py-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <item.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.2fr]">
          <div>
            <button onClick={() => navigate({ page: 'home' })} className="mb-4 flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="text-xl font-semibold tracking-tight">Bookshelf</span>
            </button>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">Discover famous bestsellers, timeless classics, and practical reads curated for Indian readers.</p>
            <div className="mt-5 flex items-center gap-2">
              {[
                { icon: Facebook, label: 'Facebook' },
                { icon: Twitter, label: 'Twitter' },
                { icon: Instagram, label: 'Instagram' },
                { icon: Youtube, label: 'YouTube' },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  title={`${label} (coming soon)`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-primary cursor-default"
                >
                  <Icon className="h-4 w-4" />
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-wide">Navigation</h3>
            <ul className="space-y-2.5">
              {[{ l: 'Home', p: 'home' as const }, { l: 'Shop', p: 'shop' as const }, { l: 'Cart', p: 'cart' as const }].map(i => (
                <li key={i.l}><button onClick={() => navigate({ page: i.p })} className="text-sm text-muted-foreground transition-colors hover:text-primary">{i.l}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-wide">Categories</h3>
            <ul className="space-y-2.5">
              {[
                ['Fiction', 'fiction'],
                ['Self Help', 'self-help'],
                ['Technology', 'technology'],
                ['Business', 'business'],
                ['Finance', 'finance'],
                ['Science', 'science'],
              ].map(([label, slug]) => (
                <li key={slug}><button onClick={() => navigate({ page: 'shop', category: slug })} className="text-sm text-muted-foreground transition-colors hover:text-primary">{label}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-sm font-semibold tracking-wide">Stay Connected</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">Get new arrivals and reader favorites in your inbox.</p>
            <div className="mt-4 flex overflow-hidden rounded-lg border bg-background shadow-sm">
              <input aria-label="Newsletter email" placeholder="you@example.com" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none" />
              <button title="Subscribe" className="flex h-10 w-10 shrink-0 items-center justify-center bg-primary text-primary-foreground transition-colors hover:bg-primary/90">
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 space-y-2.5">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" /> hello@bookshelf.com</p>
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Send className="h-3.5 w-3.5 shrink-0" /> +91 98765 43210</p>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t pt-6 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <span>&copy; {new Date().getFullYear()} Bookshelf. All rights reserved.</span>
          <span className="flex items-center gap-1.5"><BookOpen className="h-3 w-3" /> Made for book lovers in India.</span>
        </div>
      </div>
    </footer>
  )
}

/* ─── Main App Content ─── */
function AppContent() {
  const { route } = useRouter()

  const renderView = () => {
    switch (route.page) {
      case 'home': return <HomeView />
      case 'shop': return <ShopView />
      case 'book': return <BookDetailView />
      case 'cart': return <CartView />
      case 'checkout': return <CheckoutView />
      case 'login': case 'register': return <AuthView />
      case 'profile': return <ProfileView />
      case 'orders': return <OrdersView />
      case 'admin': return <AdminView />
      default: return <HomeView />
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1">{renderView()}</main>
      <Footer />
    </div>
  )
}

/* ─── Root ─── */
export default function Home({ initialRoute }: { initialRoute?: Route }) {
  return (
    <ErrorBoundary>
      <SessionProvider>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <RouterProvider initialRoute={initialRoute}>
            <CartProvider>
              <WishlistProvider>
                <AppContent />
              </WishlistProvider>
            </CartProvider>
          </RouterProvider>
        </ThemeProvider>
      </SessionProvider>
    </ErrorBoundary>
  )
}
