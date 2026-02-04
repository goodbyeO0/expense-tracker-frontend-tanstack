import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useAuth } from '../contexts/AuthContext'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { useState, useEffect } from 'react'
import { expenseApi, categoryApi, budgetApi, type Expense, type Budget, getErrorMessage } from '../lib/api-client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Progress } from '../components/ui/progress'
import { Wallet, Tag, Receipt, ArrowRight, Loader2, MapPin, Clock, PiggyBank, AlertTriangle, AlertCircle, TrendingUp } from 'lucide-react'

export const Route = createFileRoute('/')({
  component: HomeComponent,
})

function HomeComponent() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState(0)
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = async () => {
    if (!isAuthenticated) return

    try {
      setIsLoading(true)
      const [expensesData, categoriesData, budgetsData] = await Promise.all([
        expenseApi.getAll(),
        categoryApi.getAll(),
        budgetApi.getActive(),
      ])
      setExpenses(expensesData)
      setCategories(categoriesData.length)
      setBudgets(budgetsData)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [isAuthenticated])

  // Calculate statistics
  const totalExpenses = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0)
  const thisMonthExpenses = expenses
    .filter(exp => {
      const expDate = new Date(exp.expenseDate)
      const now = new Date()
      return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear()
    })
    .reduce((sum, exp) => sum + Number(exp.amount), 0)

  // Calculate spent amount for each budget
  const calculateSpent = (budget: Budget): number => {
    return expenses
      .filter(exp => exp.category.id === budget.category.id)
      .filter(exp => {
        const expDate = new Date(exp.expenseDate)
        const startDate = new Date(budget.startDate)
        const endDate = new Date(budget.endDate)
        return expDate >= startDate && expDate <= endDate
      })
      .reduce((sum, exp) => sum + Number(exp.amount), 0)
  }

  // Calculate budget status
  const getBudgetStatus = (budget: Budget, spent: number) => {
    if (!budget.alertThreshold) return 'normal'
    const percentage = (spent / budget.amount) * 100
    const alertPercentage = (budget.alertThreshold / budget.amount) * 100

    if (percentage >= 100) return 'exceeded'
    if (percentage >= alertPercentage) return 'warning'
    return 'normal'
  }

  // Calculate budget statistics
  const totalBudget = budgets.reduce((sum, budget) => sum + budget.amount, 0)
  const totalSpentInBudget = budgets.reduce((sum, budget) => sum + calculateSpent(budget), 0)
  const exceededBudgets = budgets.filter(budget => getBudgetStatus(budget, calculateSpent(budget)) === 'exceeded')
  const warningBudgets = budgets.filter(budget => getBudgetStatus(budget, calculateSpent(budget)) === 'warning')

  // Get budget utilization with category names
  const budgetUtilization = budgets.map(budget => {
    const spent = calculateSpent(budget)
    const remaining = budget.amount - spent
    const percentage = Math.min((spent / budget.amount) * 100, 100)
    const status = getBudgetStatus(budget, spent)

    return {
      category: budget.category.name,
      budget: budget.amount,
      spent,
      remaining,
      percentage,
      status,
      period: budget.period,
      startDate: budget.startDate,
      endDate: budget.endDate,
    }
  }).sort((a, b) => b.percentage - a.percentage)

  // Get recent expenses (last 5)
  const recentExpenses = [...expenses].sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  ).slice(0, 5)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-MY', {
      style: 'currency',
      currency: 'MYR',
    }).format(amount)
  }

  return (
    <ProtectedRoute>
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Welcome Section */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Track your expenses and manage your budget efficiently.
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                    <Wallet className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
                    <p className="text-xs text-muted-foreground">All time</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">This Month</CardTitle>
                    <Wallet className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(thisMonthExpenses)}</div>
                    <p className="text-xs text-muted-foreground">
                      {new Date().toLocaleDateString('en-US', { month: 'long' })}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Budget</CardTitle>
                    <PiggyBank className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(totalBudget)}</div>
                    <p className="text-xs text-muted-foreground">{budgets.length} active budgets</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Budget Spent</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(totalSpentInBudget)}</div>
                    <p className="text-xs text-muted-foreground">
                      {totalBudget > 0 ? `${((totalSpentInBudget / totalBudget) * 100).toFixed(0)}% utilized` : 'No budgets set'}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Budget Alerts */}
              {(exceededBudgets.length > 0 || warningBudgets.length > 0) && (
                <div className="space-y-3">
                  {exceededBudgets.length > 0 && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        {exceededBudgets.length === 1
                          ? '1 budget has been exceeded!'
                          : `${exceededBudgets.length} budgets have been exceeded!`}
                      </AlertDescription>
                    </Alert>
                  )}
                  {warningBudgets.length > 0 && (
                    <Alert className="border-yellow-500 text-yellow-700 bg-yellow-50 dark:bg-yellow-950/20">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        {warningBudgets.length === 1
                          ? '1 budget is approaching its limit.'
                          : `${warningBudgets.length} budgets are approaching their limits.`}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* Budget Overview */}
              {budgets.length > 0 && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Budget Overview</CardTitle>
                      <CardDescription>Track your spending against budget limits</CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate({ to: '/budgets' })}
                      className="gap-1"
                    >
                      Manage
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {budgetUtilization.map((budget) => (
                        <div key={budget.category} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-medium capitalize">{budget.category}</span>
                              <Badge variant="outline" className="text-xs capitalize">
                                {budget.period}
                              </Badge>
                              {budget.status === 'exceeded' && (
                                <Badge variant="destructive" className="gap-1">
                                  <AlertCircle className="h-3 w-3" />
                                  Exceeded
                                </Badge>
                              )}
                              {budget.status === 'warning' && (
                                <Badge variant="secondary" className="gap-1 text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30">
                                  <AlertTriangle className="h-3 w-3" />
                                  Warning
                                </Badge>
                              )}
                            </div>
                            <div className="text-right text-sm">
                              <span className={budget.status === 'exceeded' ? 'text-destructive font-semibold' : ''}>
                                {formatCurrency(budget.spent)}
                              </span>
                              <span className="text-muted-foreground"> / {formatCurrency(budget.budget)}</span>
                            </div>
                          </div>
                          <Progress
                            value={budget.percentage}
                            className={`h-2 ${budget.status === 'exceeded' ? '[&>div]:bg-destructive' : budget.status === 'warning' ? '[&>div]:bg-yellow-500' : ''}`}
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>{budget.percentage.toFixed(0)}% used</span>
                            <span className={budget.remaining < 0 ? 'text-destructive' : budget.remaining < budget.budget * 0.2 ? 'text-yellow-600' : ''}>
                              {budget.remaining < 0
                                ? `${formatCurrency(Math.abs(budget.remaining))} over`
                                : `${formatCurrency(budget.remaining)} remaining`}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Empty Budget State */}
              {budgets.length === 0 && (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center py-8">
                    <PiggyBank className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No budgets set</h3>
                    <p className="text-muted-foreground text-center mb-4">
                      Create budgets to track and limit your spending by category.
                    </p>
                    <Button onClick={() => navigate({ to: '/budgets' })} className="gap-2">
                      <PiggyBank className="h-4 w-4" />
                      Create Your First Budget
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Recent Expenses */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Recent Expenses</CardTitle>
                    <CardDescription>Your latest transactions</CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate({ to: '/expenses' })}
                    className="gap-1"
                  >
                    View All
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  {recentExpenses.length === 0 ? (
                    <div className="text-center py-8">
                      <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground mb-4">No expenses yet</p>
                      <Button onClick={() => navigate({ to: '/expenses' })} className="gap-2">
                        <Receipt className="h-4 w-4" />
                        Add Your First Expense
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {recentExpenses.map((expense) => (
                        <div
                          key={expense.id}
                          className="flex items-start justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="secondary">{expense.category.name}</Badge>
                              {expense.paymentMethod && (
                                <Badge variant="outline" className="text-xs">
                                  {expense.paymentMethod}
                                </Badge>
                              )}
                            </div>
                            {expense.description && (
                              <p className="text-sm text-muted-foreground">{expense.description}</p>
                            )}
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span>{expense.expenseDate}</span>
                              {expense.expenseTime && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {expense.expenseTime}
                                </span>
                              )}
                              {expense.locationAddress && (
                                <span className="flex items-center gap-1 truncate max-w-[150px]">
                                  <MapPin className="h-3 w-3" />
                                  {expense.locationAddress}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{formatCurrency(Number(expense.amount))}</p>
                          </div>
                        </div>
                      ))}
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => navigate({ to: '/expenses' })}
                      >
                        View All Expenses
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </ProtectedRoute>
  )
}
