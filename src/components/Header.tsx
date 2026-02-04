import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Home, Menu, X, LogOut, LogIn, User, Wallet, Tag, Receipt, PiggyBank } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from './ui/button'

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const { user, isAuthenticated, logout, isLoading } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setIsOpen(false)
    navigate({ to: '/login' })
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center gap-4 px-4">
          <button
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-10 w-10"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
            <Wallet className="h-6 w-6 text-primary" />
            <span>ExpenseTracker</span>
          </Link>

          <div className="ml-auto flex items-center gap-2">
            {isLoading ? (
              <div className="h-9 w-20 bg-muted animate-pulse rounded" />
            ) : isAuthenticated ? (
              <>
                <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="h-4 w-4" />
                  <span className="font-medium text-foreground">{user?.fullName}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={() => navigate({ to: '/signup' })}
                className="gap-2"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Sign up</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Sidebar Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-72 bg-background border-r shadow-lg z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2 font-semibold text-lg">
            <Wallet className="h-5 w-5 text-primary" />
            <span>Menu</span>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-9 w-9"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
            activeProps={{
              className: 'flex items-center gap-3 px-3 py-2 rounded-lg bg-accent text-accent-foreground transition-colors',
            }}
          >
            <Home size={20} />
            <span className="font-medium">Home</span>
          </Link>

          {/* Authenticated Navigation */}
          {isAuthenticated && (
            <>
              <Link
                to="/categories"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
                activeProps={{
                  className: 'flex items-center gap-3 px-3 py-2 rounded-lg bg-accent text-accent-foreground transition-colors',
                }}
              >
                <Tag size={20} />
                <span className="font-medium">Categories</span>
              </Link>

              <Link
                to="/expenses"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
                activeProps={{
                  className: 'flex items-center gap-3 px-3 py-2 rounded-lg bg-accent text-accent-foreground transition-colors',
                }}
              >
                <Receipt size={20} />
                <span className="font-medium">Expenses</span>
              </Link>

              <Link
                to="/budgets"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
                activeProps={{
                  className: 'flex items-center gap-3 px-3 py-2 rounded-lg bg-accent text-accent-foreground transition-colors',
                }}
              >
                <PiggyBank size={20} />
                <span className="font-medium">Budgets</span>
              </Link>

              <Link
                to="/profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
                activeProps={{
                  className: 'flex items-center gap-3 px-3 py-2 rounded-lg bg-accent text-accent-foreground transition-colors',
                }}
              >
                <User size={20} />
                <span className="font-medium">Profile</span>
              </Link>
            </>
          )}

          {/* Auth State in Sidebar */}
          {isAuthenticated && (
            <div className="pt-4 border-t mt-4">
              <div className="px-3 py-2">
                <p className="text-sm font-medium">{user?.fullName}</p>
                <p className="text-xs text-muted-foreground">@{user?.username}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-destructive"
              >
                <LogOut size={20} />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          )}

          {!isAuthenticated && !isLoading && (
            <div className="pt-4 border-t mt-4 space-y-1">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <LogIn size={20} />
                <span className="font-medium">Sign in</span>
              </Link>
              <Link
                to="/signup"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <User size={20} />
                <span className="font-medium">Create account</span>
              </Link>
            </div>
          )}
        </nav>
      </aside>
    </>
  )
}
