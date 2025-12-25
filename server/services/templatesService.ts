/**
 * PROJECT TEMPLATES SERVICE
 * 
 * Provides full starter app templates that users can clone and customize:
 * - E-commerce storefront
 * - Admin dashboard
 * - Chat application
 * - Blog/CMS
 * - Landing page
 * - SaaS starter
 * - Mobile app shell
 */

export interface TemplateFile {
  path: string;
  content: string;
  language: string;
}

export interface TemplateFeature {
  name: string;
  description: string;
  included: boolean;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  category: "web" | "mobile" | "fullstack" | "api";
  stack: string[];
  features: TemplateFeature[];
  files: TemplateFile[];
  thumbnail: string;
  screenshot?: string; // URL to preview screenshot
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedTime: string;
  author: string;
  downloads: number;
  rating: number;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// STARTER TEMPLATES
// ============================================

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  // 1. E-COMMERCE STOREFRONT
  {
    id: "ecommerce-storefront",
    name: "E-Commerce Storefront",
    description: "A modern e-commerce storefront with product catalog, cart, and checkout",
    longDescription: "Complete e-commerce solution with product listings, search, filtering, shopping cart, user authentication, and Stripe checkout integration. Built with React, TypeScript, and Tailwind CSS.",
    screenshot: "/templates/ecommerce-preview.png",
    category: "fullstack",
    stack: ["React", "TypeScript", "Tailwind CSS", "Node.js", "Stripe"],
    features: [
      { name: "Product Catalog", description: "Browse products with images, prices, and descriptions", included: true },
      { name: "Search & Filter", description: "Find products by name, category, or price range", included: true },
      { name: "Shopping Cart", description: "Add items, update quantities, and view totals", included: true },
      { name: "User Authentication", description: "Sign up, login, and manage account", included: true },
      { name: "Stripe Checkout", description: "Secure payment processing with Stripe", included: true },
      { name: "Order History", description: "View past orders and track shipments", included: true },
      { name: "Admin Dashboard", description: "Manage products, orders, and customers", included: false },
    ],
    files: [
      {
        path: "src/App.tsx",
        language: "typescript",
        content: `import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CartProvider } from './contexts/CartContext';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Register from './pages/Register';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main className="container mx-auto px-4 py-8">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/:id" element={<ProductDetail />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}`
      },
      {
        path: "src/contexts/CartContext.tsx",
        language: "typescript",
        content: `import { createContext, useContext, useState, ReactNode } from 'react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (item: Omit<CartItem, 'quantity'>) => {
    setItems(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => 
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems(prev => prev.map(i => 
      i.id === id ? { ...i, quantity } : i
    ));
  };

  const clearCart = () => setItems([]);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, total }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};`
      },
      {
        path: "src/components/ProductCard.tsx",
        language: "typescript",
        content: `import { Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  image: string;
  description: string;
}

export default function ProductCard({ id, name, price, image, description }: ProductCardProps) {
  const { addItem } = useCart();

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <Link to={\`/products/\${id}\`}>
        <img src={image} alt={name} className="w-full h-48 object-cover" />
      </Link>
      <div className="p-4">
        <Link to={\`/products/\${id}\`}>
          <h3 className="text-lg font-semibold text-gray-800 hover:text-blue-600">{name}</h3>
        </Link>
        <p className="text-gray-600 text-sm mt-1 line-clamp-2">{description}</p>
        <div className="flex items-center justify-between mt-4">
          <span className="text-xl font-bold text-blue-600">\${price.toFixed(2)}</span>
          <button
            onClick={() => addItem({ id, name, price, image })}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}`
      }
    ],
    thumbnail: "🛒",
    difficulty: "intermediate",
    estimatedTime: "4-6 hours",
    author: "Zidni Forge",
    downloads: 1250,
    rating: 4.8,
    tags: ["e-commerce", "stripe", "react", "shopping", "payments"],
    createdAt: new Date("2024-01-15"),
    updatedAt: new Date("2024-12-01")
  },

  // 2. ADMIN DASHBOARD
  {
    id: "admin-dashboard",
    name: "Admin Dashboard",
    description: "A comprehensive admin dashboard with analytics, user management, and data tables",
    longDescription: "Full-featured admin panel with charts, statistics, user management, data tables with sorting/filtering, and role-based access control. Perfect for managing any SaaS application.",
    screenshot: "/templates/dashboard-preview.png",
    category: "fullstack",
    stack: ["React", "TypeScript", "Tailwind CSS", "Recharts", "TanStack Table"],
    features: [
      { name: "Analytics Dashboard", description: "Charts and KPIs for key metrics", included: true },
      { name: "User Management", description: "Create, edit, delete users with roles", included: true },
      { name: "Data Tables", description: "Sortable, filterable, paginated tables", included: true },
      { name: "Role-Based Access", description: "Admin, editor, viewer permissions", included: true },
      { name: "Dark Mode", description: "Toggle between light and dark themes", included: true },
      { name: "Notifications", description: "Real-time alerts and notifications", included: true },
      { name: "Settings Panel", description: "Configure application settings", included: true },
    ],
    files: [
      {
        path: "src/App.tsx",
        language: "typescript",
        content: `import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

type Page = 'dashboard' | 'users' | 'analytics' | 'settings';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'users': return <Users />;
      case 'analytics': return <Analytics />;
      case 'settings': return <Settings />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      <Sidebar 
        open={sidebarOpen} 
        currentPage={currentPage}
        onNavigate={setCurrentPage}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}`
      },
      {
        path: "src/components/StatCard.tsx",
        language: "typescript",
        content: `interface StatCardProps {
  title: string;
  value: string | number;
  change: number;
  icon: React.ReactNode;
}

export default function StatCard({ title, value, change, icon }: StatCardProps) {
  const isPositive = change >= 0;
  
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
          <p className={\`text-sm mt-2 \${isPositive ? 'text-green-600' : 'text-red-600'}\`}>
            {isPositive ? '↑' : '↓'} {Math.abs(change)}% from last month
          </p>
        </div>
        <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
          {icon}
        </div>
      </div>
    </div>
  );
}`
      },
      {
        path: "src/pages/Dashboard.tsx",
        language: "typescript",
        content: `import { Users, DollarSign, ShoppingCart, TrendingUp } from 'lucide-react';
import StatCard from '../components/StatCard';
import RevenueChart from '../components/RevenueChart';
import RecentOrders from '../components/RecentOrders';

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Users" 
          value="12,345" 
          change={12.5} 
          icon={<Users className="h-6 w-6 text-blue-600" />} 
        />
        <StatCard 
          title="Revenue" 
          value="$45,678" 
          change={8.2} 
          icon={<DollarSign className="h-6 w-6 text-green-600" />} 
        />
        <StatCard 
          title="Orders" 
          value="1,234" 
          change={-3.1} 
          icon={<ShoppingCart className="h-6 w-6 text-purple-600" />} 
        />
        <StatCard 
          title="Growth" 
          value="23.5%" 
          change={15.3} 
          icon={<TrendingUp className="h-6 w-6 text-orange-600" />} 
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart />
        <RecentOrders />
      </div>
    </div>
  );
}`
      }
    ],
    thumbnail: "📊",
    difficulty: "intermediate",
    estimatedTime: "3-5 hours",
    author: "Zidni Forge",
    downloads: 2100,
    rating: 4.9,
    tags: ["admin", "dashboard", "analytics", "charts", "management"],
    createdAt: new Date("2024-02-01"),
    updatedAt: new Date("2024-12-10")
  },

  // 3. CHAT APPLICATION
  {
    id: "chat-application",
    name: "Real-Time Chat App",
    description: "A modern chat application with real-time messaging and AI integration",
    longDescription: "Full-featured chat application with real-time messaging, typing indicators, read receipts, file sharing, and AI chatbot integration. Built with WebSockets for instant communication.",
    screenshot: "/templates/chat-preview.png",
    category: "fullstack",
    stack: ["React", "TypeScript", "WebSocket", "Node.js", "OpenAI"],
    features: [
      { name: "Real-Time Messaging", description: "Instant message delivery with WebSockets", included: true },
      { name: "Typing Indicators", description: "See when others are typing", included: true },
      { name: "Read Receipts", description: "Know when messages are read", included: true },
      { name: "File Sharing", description: "Share images and documents", included: true },
      { name: "AI Chatbot", description: "Integrated AI assistant", included: true },
      { name: "Group Chats", description: "Create and manage group conversations", included: true },
      { name: "Message Search", description: "Search through chat history", included: false },
    ],
    files: [
      {
        path: "src/App.tsx",
        language: "typescript",
        content: `import { useState } from 'react';
import ChatList from './components/ChatList';
import ChatWindow from './components/ChatWindow';
import { ChatProvider } from './contexts/ChatContext';

export default function App() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);

  return (
    <ChatProvider>
      <div className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        <div className="w-80 bg-white border-r">
          <ChatList onSelectChat={setSelectedChat} selectedChat={selectedChat} />
        </div>
        
        {/* Main Chat Area */}
        <div className="flex-1">
          {selectedChat ? (
            <ChatWindow chatId={selectedChat} />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              Select a conversation to start chatting
            </div>
          )}
        </div>
      </div>
    </ChatProvider>
  );
}`
      },
      {
        path: "src/components/MessageBubble.tsx",
        language: "typescript",
        content: `interface MessageBubbleProps {
  content: string;
  timestamp: Date;
  isOwn: boolean;
  status?: 'sent' | 'delivered' | 'read';
  senderName?: string;
  senderAvatar?: string;
}

export default function MessageBubble({ 
  content, 
  timestamp, 
  isOwn, 
  status,
  senderName,
  senderAvatar 
}: MessageBubbleProps) {
  return (
    <div className={\`flex \${isOwn ? 'justify-end' : 'justify-start'} mb-4\`}>
      {!isOwn && senderAvatar && (
        <img src={senderAvatar} alt={senderName} className="w-8 h-8 rounded-full mr-2" />
      )}
      <div className={\`max-w-[70%] \${isOwn ? 'bg-blue-600 text-white' : 'bg-white'} rounded-2xl px-4 py-2 shadow-sm\`}>
        {!isOwn && senderName && (
          <p className="text-xs text-gray-500 mb-1">{senderName}</p>
        )}
        <p className="text-sm">{content}</p>
        <div className={\`flex items-center justify-end gap-1 mt-1 \${isOwn ? 'text-blue-200' : 'text-gray-400'}\`}>
          <span className="text-xs">
            {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {isOwn && status && (
            <span className="text-xs">
              {status === 'read' ? '✓✓' : status === 'delivered' ? '✓✓' : '✓'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}`
      }
    ],
    thumbnail: "💬",
    difficulty: "advanced",
    estimatedTime: "6-8 hours",
    author: "Zidni Forge",
    downloads: 890,
    rating: 4.7,
    tags: ["chat", "real-time", "websocket", "messaging", "ai"],
    createdAt: new Date("2024-03-01"),
    updatedAt: new Date("2024-11-15")
  },

  // 4. BLOG/CMS
  {
    id: "blog-cms",
    name: "Blog & CMS",
    description: "A modern blog platform with content management and markdown support",
    longDescription: "Complete blogging platform with rich text editor, markdown support, categories, tags, comments, and SEO optimization. Perfect for personal blogs or content-driven websites.",
    screenshot: "/templates/blog-preview.png",
    category: "fullstack",
    stack: ["React", "TypeScript", "MDX", "Tailwind CSS", "Node.js"],
    features: [
      { name: "Rich Text Editor", description: "WYSIWYG editor with markdown support", included: true },
      { name: "Categories & Tags", description: "Organize content with taxonomies", included: true },
      { name: "Comments System", description: "Nested comments with moderation", included: true },
      { name: "SEO Optimization", description: "Meta tags, sitemaps, and structured data", included: true },
      { name: "Image Optimization", description: "Automatic image resizing and lazy loading", included: true },
      { name: "RSS Feed", description: "Auto-generated RSS feed for subscribers", included: true },
      { name: "Newsletter", description: "Email subscription and newsletter", included: false },
    ],
    files: [
      {
        path: "src/App.tsx",
        language: "typescript",
        content: `import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import BlogPost from './pages/BlogPost';
import Category from './pages/Category';
import About from './pages/About';
import Admin from './pages/Admin';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/post/:slug" element={<BlogPost />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin/*" element={<Admin />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}`
      },
      {
        path: "src/components/PostCard.tsx",
        language: "typescript",
        content: `import { Link } from 'react-router-dom';

interface PostCardProps {
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  author: { name: string; avatar: string };
  publishedAt: Date;
  category: string;
  readTime: number;
}

export default function PostCard({
  slug,
  title,
  excerpt,
  coverImage,
  author,
  publishedAt,
  category,
  readTime
}: PostCardProps) {
  return (
    <article className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      <Link to={\`/post/\${slug}\`}>
        <img src={coverImage} alt={title} className="w-full h-48 object-cover" />
      </Link>
      <div className="p-6">
        <Link to={\`/category/\${category.toLowerCase()}\`}>
          <span className="text-sm text-blue-600 font-medium hover:underline">{category}</span>
        </Link>
        <Link to={\`/post/\${slug}\`}>
          <h2 className="text-xl font-bold text-gray-900 mt-2 hover:text-blue-600 transition-colors">
            {title}
          </h2>
        </Link>
        <p className="text-gray-600 mt-2 line-clamp-2">{excerpt}</p>
        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <img src={author.avatar} alt={author.name} className="w-8 h-8 rounded-full" />
            <span className="text-sm text-gray-700">{author.name}</span>
          </div>
          <div className="text-sm text-gray-500">
            {publishedAt.toLocaleDateString()} · {readTime} min read
          </div>
        </div>
      </div>
    </article>
  );
}`
      }
    ],
    thumbnail: "📝",
    difficulty: "intermediate",
    estimatedTime: "4-6 hours",
    author: "Zidni Forge",
    downloads: 1560,
    rating: 4.6,
    tags: ["blog", "cms", "markdown", "content", "seo"],
    createdAt: new Date("2024-01-20"),
    updatedAt: new Date("2024-12-05")
  },

  // 5. LANDING PAGE
  {
    id: "landing-page",
    name: "SaaS Landing Page",
    description: "A high-converting landing page for SaaS products with animations",
    longDescription: "Beautiful, responsive landing page with hero section, features grid, pricing tables, testimonials, FAQ, and contact form. Includes smooth scroll animations and mobile optimization.",
    screenshot: "/templates/landing-preview.png",
    category: "web",
    stack: ["React", "TypeScript", "Tailwind CSS", "Framer Motion"],
    features: [
      { name: "Hero Section", description: "Eye-catching hero with CTA buttons", included: true },
      { name: "Features Grid", description: "Showcase product features with icons", included: true },
      { name: "Pricing Tables", description: "Compare pricing plans", included: true },
      { name: "Testimonials", description: "Customer reviews carousel", included: true },
      { name: "FAQ Accordion", description: "Expandable FAQ section", included: true },
      { name: "Contact Form", description: "Lead capture form", included: true },
      { name: "Animations", description: "Smooth scroll and hover animations", included: true },
    ],
    files: [
      {
        path: "src/App.tsx",
        language: "typescript",
        content: `import Navbar from './components/Navbar';
import Hero from './sections/Hero';
import Features from './sections/Features';
import Pricing from './sections/Pricing';
import Testimonials from './sections/Testimonials';
import FAQ from './sections/FAQ';
import CTA from './sections/CTA';
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Pricing />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}`
      },
      {
        path: "src/sections/Hero.tsx",
        language: "typescript",
        content: `import { motion } from 'framer-motion';

export default function Hero() {
  return (
    <section className="relative pt-32 pb-20 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50" />
      
      <div className="container mx-auto px-4 relative">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto"
        >
          <span className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
            🚀 Now in Public Beta
          </span>
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight">
            Build Apps <span className="text-blue-600">Faster</span> Than
            <br />Anyone in the Market
          </h1>
          <p className="text-xl text-gray-600 mt-6 max-w-2xl mx-auto">
            The AI-powered development platform that learns your preferences, 
            enforces your rules, and generates production-ready code.
          </p>
          <div className="flex items-center justify-center gap-4 mt-8">
            <button className="px-8 py-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/30">
              Start Free Trial
            </button>
            <button className="px-8 py-4 bg-white text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors border">
              Watch Demo
            </button>
          </div>
        </motion.div>

        {/* Hero Image */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-16"
        >
          <div className="bg-gray-900 rounded-2xl shadow-2xl p-4 max-w-5xl mx-auto">
            <div className="bg-gray-800 rounded-lg h-96 flex items-center justify-center text-gray-500">
              [Product Screenshot]
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}`
      },
      {
        path: "src/sections/Pricing.tsx",
        language: "typescript",
        content: `import { Check } from 'lucide-react';

const plans = [
  {
    name: 'Starter',
    price: 0,
    description: 'Perfect for trying out the platform',
    features: ['5 projects', '1,000 generations/month', 'Community support', 'Basic templates'],
    cta: 'Get Started',
    popular: false
  },
  {
    name: 'Pro',
    price: 29,
    description: 'For professional developers',
    features: ['Unlimited projects', '10,000 generations/month', 'Priority support', 'All templates', 'Custom DNA', 'Team collaboration'],
    cta: 'Start Free Trial',
    popular: true
  },
  {
    name: 'Enterprise',
    price: 99,
    description: 'For large teams and organizations',
    features: ['Everything in Pro', 'Unlimited generations', 'Dedicated support', 'Custom integrations', 'SLA guarantee', 'On-premise option'],
    cta: 'Contact Sales',
    popular: false
  }
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900">Simple, Transparent Pricing</h2>
          <p className="text-xl text-gray-600 mt-4">Choose the plan that fits your needs</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan) => (
            <div 
              key={plan.name}
              className={\`bg-white rounded-2xl p-8 \${plan.popular ? 'ring-2 ring-blue-600 shadow-xl' : 'shadow-sm'}\`}
            >
              {plan.popular && (
                <span className="inline-block px-3 py-1 bg-blue-600 text-white text-sm rounded-full mb-4">
                  Most Popular
                </span>
              )}
              <h3 className="text-2xl font-bold text-gray-900">{plan.name}</h3>
              <p className="text-gray-600 mt-2">{plan.description}</p>
              <div className="mt-6">
                <span className="text-4xl font-bold text-gray-900">\${plan.price}</span>
                <span className="text-gray-600">/month</span>
              </div>
              <ul className="mt-8 space-y-4">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-green-500" />
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>
              <button className={\`w-full mt-8 py-3 rounded-xl font-semibold transition-colors \${
                plan.popular 
                  ? 'bg-blue-600 text-white hover:bg-blue-700' 
                  : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
              }\`}>
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}`
      }
    ],
    thumbnail: "🚀",
    difficulty: "beginner",
    estimatedTime: "2-3 hours",
    author: "Zidni Forge",
    downloads: 3200,
    rating: 4.9,
    tags: ["landing", "saas", "marketing", "conversion", "animations"],
    createdAt: new Date("2024-02-15"),
    updatedAt: new Date("2024-12-15")
  },

  // 6. MOBILE APP SHELL (Flutter)
  {
    id: "flutter-app-shell",
    name: "Flutter App Shell",
    description: "A production-ready Flutter app template with authentication and navigation",
    longDescription: "Complete Flutter application shell with Firebase authentication, bottom navigation, state management with Riverpod, and clean architecture. Ready for both iOS and Android.",
    screenshot: "/templates/flutter-preview.png",
    category: "mobile",
    stack: ["Flutter", "Dart", "Firebase", "Riverpod"],
    features: [
      { name: "Firebase Auth", description: "Email/password and Google sign-in", included: true },
      { name: "Bottom Navigation", description: "Tab-based navigation pattern", included: true },
      { name: "State Management", description: "Riverpod for reactive state", included: true },
      { name: "Clean Architecture", description: "Layered architecture pattern", included: true },
      { name: "Theme Support", description: "Light and dark mode", included: true },
      { name: "Localization", description: "Multi-language support", included: true },
      { name: "Push Notifications", description: "Firebase Cloud Messaging", included: false },
    ],
    files: [
      {
        path: "lib/main.dart",
        language: "dart",
        content: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'firebase_options.dart';
import 'app.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );
  runApp(
    const ProviderScope(
      child: MyApp(),
    ),
  );
}`
      },
      {
        path: "lib/app.dart",
        language: "dart",
        content: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'features/auth/presentation/auth_wrapper.dart';
import 'core/theme/app_theme.dart';

class MyApp extends ConsumerWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeModeProvider);
    
    return MaterialApp(
      title: 'My App',
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: themeMode,
      home: const AuthWrapper(),
      debugShowCheckedModeBanner: false,
    );
  }
}

final themeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.system);`
      },
      {
        path: "lib/features/home/presentation/home_screen.dart",
        language: "dart",
        content: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar.large(
            title: const Text('Home'),
            actions: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined),
                onPressed: () {},
              ),
            ],
          ),
          SliverPadding(
            padding: const EdgeInsets.all(16),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                _buildWelcomeCard(context),
                const SizedBox(height: 16),
                _buildQuickActions(context),
                const SizedBox(height: 16),
                _buildRecentActivity(context),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildWelcomeCard(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Welcome back!',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 8),
            Text(
              'Here\\'s what\\'s happening today',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: Colors.grey,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildQuickActions(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Quick Actions',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: _ActionCard(
                icon: Icons.add_circle_outline,
                label: 'Create',
                color: Colors.blue,
                onTap: () {},
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _ActionCard(
                icon: Icons.search,
                label: 'Search',
                color: Colors.green,
                onTap: () {},
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _ActionCard(
                icon: Icons.share,
                label: 'Share',
                color: Colors.orange,
                onTap: () {},
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildRecentActivity(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Recent Activity',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: 12),
        Card(
          child: ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: 5,
            separatorBuilder: (_, __) => const Divider(height: 1),
            itemBuilder: (context, index) {
              return ListTile(
                leading: CircleAvatar(
                  backgroundColor: Colors.grey[200],
                  child: const Icon(Icons.history, color: Colors.grey),
                ),
                title: Text('Activity \${index + 1}'),
                subtitle: const Text('2 hours ago'),
                trailing: const Icon(Icons.chevron_right),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _ActionCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _ActionCard({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Icon(icon, color: color, size: 32),
              const SizedBox(height: 8),
              Text(label, style: const TextStyle(fontWeight: FontWeight.w500)),
            ],
          ),
        ),
      ),
    );
  }
}`
      }
    ],
    thumbnail: "📱",
    difficulty: "intermediate",
    estimatedTime: "3-4 hours",
    author: "Zidni Forge",
    downloads: 980,
    rating: 4.7,
    tags: ["flutter", "mobile", "firebase", "riverpod", "ios", "android"],
    createdAt: new Date("2024-04-01"),
    updatedAt: new Date("2024-11-20")
  }
];

// ============================================
// SERVICE FUNCTIONS
// ============================================

/**
 * Get all templates
 */
export function getAllTemplates(): ProjectTemplate[] {
  return PROJECT_TEMPLATES;
}

/**
 * Get template by ID
 */
export function getTemplateById(id: string): ProjectTemplate | undefined {
  return PROJECT_TEMPLATES.find(t => t.id === id);
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: string): ProjectTemplate[] {
  if (category === "all") return PROJECT_TEMPLATES;
  return PROJECT_TEMPLATES.filter(t => t.category === category);
}

/**
 * Get templates by stack
 */
export function getTemplatesByStack(stack: string): ProjectTemplate[] {
  return PROJECT_TEMPLATES.filter(t => 
    t.stack.some(s => s.toLowerCase().includes(stack.toLowerCase()))
  );
}

/**
 * Get templates by difficulty
 */
export function getTemplatesByDifficulty(difficulty: string): ProjectTemplate[] {
  return PROJECT_TEMPLATES.filter(t => t.difficulty === difficulty);
}

/**
 * Search templates
 */
export function searchTemplates(query: string): ProjectTemplate[] {
  const lowerQuery = query.toLowerCase();
  return PROJECT_TEMPLATES.filter(t =>
    t.name.toLowerCase().includes(lowerQuery) ||
    t.description.toLowerCase().includes(lowerQuery) ||
    t.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
    t.stack.some(s => s.toLowerCase().includes(lowerQuery))
  );
}

/**
 * Get template categories
 */
export function getTemplateCategories(): { category: string; count: number }[] {
  const categories = new Map<string, number>();
  
  for (const template of PROJECT_TEMPLATES) {
    const count = categories.get(template.category) || 0;
    categories.set(template.category, count + 1);
  }

  return Array.from(categories.entries()).map(([category, count]) => ({
    category,
    count
  }));
}

/**
 * Get popular templates
 */
export function getPopularTemplates(limit: number = 5): ProjectTemplate[] {
  return [...PROJECT_TEMPLATES]
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, limit);
}

/**
 * Get recent templates
 */
export function getRecentTemplates(limit: number = 5): ProjectTemplate[] {
  return [...PROJECT_TEMPLATES]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, limit);
}

/**
 * Clone template files
 */
export function cloneTemplate(templateId: string): TemplateFile[] | null {
  const template = getTemplateById(templateId);
  if (!template) return null;
  
  return template.files.map(file => ({
    ...file,
    content: file.content
  }));
}

/**
 * Get template stats
 */
export function getTemplateStats(): {
  totalTemplates: number;
  totalDownloads: number;
  averageRating: number;
  categoryCounts: Record<string, number>;
} {
  const totalTemplates = PROJECT_TEMPLATES.length;
  const totalDownloads = PROJECT_TEMPLATES.reduce((sum, t) => sum + t.downloads, 0);
  const averageRating = PROJECT_TEMPLATES.reduce((sum, t) => sum + t.rating, 0) / totalTemplates;
  
  const categoryCounts: Record<string, number> = {};
  for (const template of PROJECT_TEMPLATES) {
    categoryCounts[template.category] = (categoryCounts[template.category] || 0) + 1;
  }

  return {
    totalTemplates,
    totalDownloads,
    averageRating: Math.round(averageRating * 10) / 10,
    categoryCounts
  };
}
