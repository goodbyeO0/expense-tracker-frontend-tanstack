import { createFileRoute } from '@tanstack/react-router'
import { useAuth } from '../contexts/AuthContext'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { useState, useEffect, useMemo } from 'react'
import {
  budgetApi,
  categoryApi,
  expenseApi,
  type Budget,
  type Category,
  type Expense,
  type CreateBudgetRequest,
  type BudgetPeriod,
  getErrorMessage,
} from '../lib/api-client'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Badge } from '../components/ui/badge'
import { Progress } from '../components/ui/progress'
import {
  Loader2,
  Plus,
  Wallet,
  Trash2,
  AlertTriangle,
  Calendar,
  TrendingUp,
  Edit,
  Check,
  AlertCircle,
} from 'lucide-react'

export const Route = createFileRoute('/budgets')({
  component: BudgetsComponent,
})

function BudgetsComponent() {
  const { isAuthenticated } = useAuth()
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)

  const [budgetForm, setBudgetForm] = useState({
    categoryId: '',
    amount: '',
    period: 'monthly' as BudgetPeriod,
    startDate: '',
    endDate: '',
    alertThreshold: '',
  })

  const fetchData = async () => {
    if (!isAuthenticated) return

    try {
      setIsLoading(true)
      const [budgetsData, categoriesData, expensesData] = await Promise.all([
        budgetApi.getActive(),
        categoryApi.getAll(),
        expenseApi.getAll(),
      ])
      setBudgets(budgetsData)
      setCategories(categoriesData)
      setExpenses(expensesData)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [isAuthenticated])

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

  const handleSubmit = async () => {
    if (!budgetForm.categoryId || !budgetForm.amount || !budgetForm.period) {
      setError('Category, amount, and period are required')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const data: CreateBudgetRequest = {
        categoryId: parseInt(budgetForm.categoryId),
        amount: parseFloat(budgetForm.amount),
        period: budgetForm.period,
        startDate: budgetForm.startDate || undefined,
        endDate: budgetForm.endDate || undefined,
        alertThreshold: budgetForm.alertThreshold ? parseFloat(budgetForm.alertThreshold) : undefined,
      }

      if (editingBudget) {
        await budgetApi.update(editingBudget.id, data)
      } else {
        await budgetApi.create(data)
      }

      await fetchData()
      setIsDialogOpen(false)
      resetForm()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await budgetApi.delete(id)
      await fetchData()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const openCreateDialog = () => {
    resetForm()
    setEditingBudget(null)
    setError('')
    setIsDialogOpen(true)
  }

  const openEditDialog = (budget: Budget) => {
    setBudgetForm({
      categoryId: budget.category.id.toString(),
      amount: budget.amount.toString(),
      period: budget.period,
      startDate: budget.startDate,
      endDate: budget.endDate,
      alertThreshold: budget.alertThreshold?.toString() || '',
    })
    setEditingBudget(budget)
    setError('')
    setIsDialogOpen(true)
  }

  const resetForm = () => {
    setBudgetForm({
      categoryId: '',
      amount: '',
      period: 'monthly',
      startDate: '',
      endDate: '',
      alertThreshold: '',
    })
    setEditingBudget(null)
    setError('')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-MY', {
      style: 'currency',
      currency: 'MYR',
    }).format(amount)
  }

  const getProgressColor = (status: string) => {
    switch (status) {
      case 'exceeded': return 'bg-destructive'
      case 'warning': return 'bg-yellow-500'
      default: return 'bg-primary'
    }
  }

  const getCategoryName = (categoryId: number) => {
    const cat = categories.find(c => c.id === categoryId)
    return cat?.name || 'Unknown'
  }

  const periodOptions = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
  ]

  if (!isAuthenticated) {
    return null
  }

  return (
    <ProtectedRoute>
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Budgets</h1>
              <p className="text-muted-foreground mt-1">
                Set spending limits for your expense categories
              </p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openCreateDialog} className="gap-2">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add Budget</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{editingBudget ? 'Edit Budget' : 'Create New Budget'}</DialogTitle>
                  <DialogDescription>
                    {editingBudget
                      ? 'Update your budget settings'
                      : 'Set a spending limit for a category'}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="budget-category">Category *</Label>
                    <Select
                      value={budgetForm.categoryId}
                      onValueChange={(v) => setBudgetForm({ ...budgetForm, categoryId: v })}
                    >
                      <SelectTrigger id="budget-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="budget-amount">Budget Amount (RM) *</Label>
                    <div className="relative">
                      <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="budget-amount"
                        type="number"
                        step="0.01"
                        placeholder="500.00"
                        value={budgetForm.amount}
                        onChange={(e) => setBudgetForm({ ...budgetForm, amount: e.target.value })}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="budget-period">Period *</Label>
                    <Select
                      value={budgetForm.period}
                      onValueChange={(v) => setBudgetForm({ ...budgetForm, period: v as BudgetPeriod })}
                    >
                      <SelectTrigger id="budget-period">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {periodOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="start-date">Start Date</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="start-date"
                          type="date"
                          value={budgetForm.startDate}
                          onChange={(e) => setBudgetForm({ ...budgetForm, startDate: e.target.value })}
                          className="pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="end-date">End Date</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="end-date"
                          type="date"
                          value={budgetForm.endDate}
                          onChange={(e) => setBudgetForm({ ...budgetForm, endDate: e.target.value })}
                          className="pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="alert-threshold">Alert Threshold (RM)</Label>
                    <div className="relative">
                      <AlertTriangle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="alert-threshold"
                        type="number"
                        step="0.01"
                        placeholder="400.00"
                        value={budgetForm.alertThreshold}
                        onChange={(e) => setBudgetForm({ ...budgetForm, alertThreshold: e.target.value })}
                        className="pl-9"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Optional: Get notified when spending reaches this amount
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit} disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : editingBudget ? (
                      'Update'
                    ) : (
                      'Create Budget'
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Error Alert */}
          {error && !isDialogOpen && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Budgets List */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : budgets.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Wallet className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No budgets yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Create budgets to track and limit your spending by category.
                </p>
                <Button onClick={openCreateDialog} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Your First Budget
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {budgets.map((budget) => {
                const spent = calculateSpent(budget)
                const remaining = budget.amount - spent
                const percentage = Math.min((spent / budget.amount) * 100, 100)
                const status = getBudgetStatus(budget, spent)

                return (
                  <Card key={budget.id} className="relative">
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                      <div className="space-y-1">
                        <CardTitle className="text-lg capitalize">
                          {getCategoryName(budget.category.id)}
                        </CardTitle>
                        <CardDescription className="capitalize">
                          {budget.period}
                        </CardDescription>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(budget)}
                          className="h-8 w-8"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(budget.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Budget</span>
                          <span className="font-semibold">{formatCurrency(budget.amount)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Spent</span>
                          <span className={status === 'exceeded' ? 'text-destructive font-semibold' : ''}>
                            {formatCurrency(spent)}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Remaining</span>
                          <span className={remaining < 0 ? 'text-destructive' : 'text-green-600'}>
                            {formatCurrency(Math.abs(remaining))}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{percentage.toFixed(0)}% used</span>
                          {budget.alertThreshold && (
                            <span>Alert at {((budget.alertThreshold / budget.amount) * 100).toFixed(0)}%</span>
                          )}
                        </div>
                        <Progress value={percentage} className="h-2" />
                        {status === 'exceeded' && (
                          <div className="flex items-center gap-2 text-destructive text-sm">
                            <AlertCircle className="h-4 w-4" />
                            <span>Budget exceeded!</span>
                          </div>
                        )}
                        {status === 'warning' && (
                          <div className="flex items-center gap-2 text-yellow-600 text-sm">
                            <AlertTriangle className="h-4 w-4" />
                            <span>Approaching alert threshold</span>
                          </div>
                        )}
                      </div>

                      <div className="text-xs text-muted-foreground space-y-1">
                        <div className="flex justify-between">
                          <span>Period:</span>
                          <span>{new Date(budget.startDate).toLocaleDateString()} - {new Date(budget.endDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </ProtectedRoute>
  )
}
