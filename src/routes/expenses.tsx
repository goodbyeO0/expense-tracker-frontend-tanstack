import { createFileRoute } from '@tanstack/react-router'
import { useAuth } from '../contexts/AuthContext'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { useState, useEffect } from 'react'
import {
  categoryApi,
  expenseApi,
  receiptApi,
  type Category,
  type Expense,
  type CreateExpenseRequest,
  type ReceiptUploadResponse,
  getErrorMessage,
  locationUtils,
} from '../lib/api-client'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Badge } from '../components/ui/badge'
import {
  Loader2,
  Plus,
  DollarSign,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Receipt,
  Trash2,
  Upload,
  MapPin as MapPinIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  File,
  ExternalLink,
} from 'lucide-react'

export const Route = createFileRoute('/expenses')({
  component: ExpensesComponent,
})

interface DayExpenses {
  date: string
  total: number
  expenses: Expense[]
}

function ExpensesComponent() {
  const { isAuthenticated } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'manual' | 'receipt'>('manual')
  const [selectedDay, setSelectedDay] = useState<DayExpenses | null>(null)
  const [isDayDialogOpen, setIsDayDialogOpen] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())

  // Manual form state
  const [manualForm, setManualForm] = useState({
    categoryId: '',
    amount: '',
    description: '',
    paymentMethod: 'cash',
    bankName: '',
    expenseDate: new Date().toISOString().split('T')[0],
    expenseTime: new Date().toTimeString().slice(0, 5),
    latitude: '',
    longitude: '',
    locationAddress: '',
  })

  // Receipt upload state
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptData, setReceiptData] = useState<ReceiptUploadResponse['data'] | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isGettingLocation, setIsGettingLocation] = useState(false)

  const fetchExpenses = async () => {
    try {
      setIsLoading(true)
      const data = await expenseApi.getAll()
      setExpenses(data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      fetchExpenses()
      fetchCategories()
    }
  }, [isAuthenticated])

  // Group expenses by date
  const expensesByDate: Record<string, DayExpenses> = expenses.reduce((acc, expense) => {
    const date = expense.expenseDate
    if (!acc[date]) {
      acc[date] = { date, total: 0, expenses: [] }
    }
    acc[date].total += Number(expense.amount)
    acc[date].expenses.push(expense)
    return acc
  }, {} as Record<string, DayExpenses>)

  // Get calendar days for current month
  const getCalendarDays = () => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDayOfWeek = firstDay.getDay()
    const daysInMonth = lastDay.getDate()

    // Helper to format date as YYYY-MM-DD in local timezone
    const formatDateLocal = (date: Date): string => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    const days: Array<{ date: string; day: number; isCurrentMonth: boolean }> = []

    // Add days from previous month
    const prevMonthLastDay = new Date(year, month, 0).getDate()
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i
      const date = new Date(year, month - 1, day)
      days.push({
        date: formatDateLocal(date),
        day,
        isCurrentMonth: false,
      })
    }

    // Add days from current month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      days.push({
        date: formatDateLocal(date),
        day,
        isCurrentMonth: true,
      })
    }

    // Add days from next month to complete the grid
    const remainingDays = 42 - days.length
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(year, month + 1, day)
      days.push({
        date: formatDateLocal(date),
        day,
        isCurrentMonth: false,
      })
    }

    return days
  }

  const calendarDays = getCalendarDays()

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev)
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1)
      } else {
        newDate.setMonth(newDate.getMonth() + 1)
      }
      return newDate
    })
  }

  const handleDayClick = (date: string) => {
    const dayExpenses = expensesByDate[date]
    if (dayExpenses) {
      setSelectedDay(dayExpenses)
      setIsDayDialogOpen(true)
    }
  }

  const getCurrentLocation = async () => {
    setIsGettingLocation(true)
    try {
      const position = await locationUtils.getCurrentPosition()
      const { latitude, longitude } = position.coords

      const address = await locationUtils.getAddressFromCoords(latitude, longitude)

      setManualForm((prev) => ({
        ...prev,
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        locationAddress: address,
      }))
    } catch (err) {
      setError('Unable to get your location. Please enable location access.')
    } finally {
      setIsGettingLocation(false)
    }
  }

  const handleManualSubmit = async () => {
    if (!manualForm.categoryId || !manualForm.amount) {
      setError('Category and amount are required')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const data: CreateExpenseRequest = {
        categoryId: parseInt(manualForm.categoryId),
        amount: parseFloat(manualForm.amount),
        description: manualForm.description || undefined,
        paymentMethod: manualForm.paymentMethod,
        bankName: manualForm.paymentMethod === 'bank' ? manualForm.bankName : undefined,
        expenseDate: manualForm.expenseDate,
        expenseTime: manualForm.expenseTime,
        latitude: manualForm.latitude || undefined,
        longitude: manualForm.longitude || undefined,
        locationAddress: manualForm.locationAddress || undefined,
      }

      await expenseApi.create(data)
      await fetchExpenses()
      setIsDialogOpen(false)
      resetManualForm()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReceiptUpload = async () => {
    if (!receiptFile) {
      setError('Please select a receipt file')
      return
    }

    setIsUploading(true)
    setError('')

    try {
      const response = await receiptApi.upload(receiptFile)
      setReceiptData(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsUploading(false)
    }
  }

  const handleCreateFromReceipt = async () => {
    if (!receiptData) return

    setIsSubmitting(true)
    setError('')

    try {
      const convertTimeFormat = (timeStr: string): string => {
        const [time, period] = timeStr.split(' ')
        if (!period) return timeStr

        const [hours, minutes] = time.split(':')
        let hour = parseInt(hours)

        if (period.toUpperCase() === 'PM' && hour !== 12) {
          hour += 12
        } else if (period.toUpperCase() === 'AM' && hour === 12) {
          hour = 0
        }

        return `${hour.toString().padStart(2, '0')}:${minutes}`
      }

      const data: CreateExpenseRequest = {
        categoryId: parseInt(manualForm.categoryId),
        amount: parseFloat(receiptData.amount),
        description: manualForm.description || receiptData.recipientName,
        referenceId: receiptData.referenceId,
        paymentMethod: 'bank',
        bankName: receiptData.bankName,
        expenseDate: receiptData.date.split('/').reverse().join('-'),
        expenseTime: convertTimeFormat(receiptData.time),
        latitude: manualForm.latitude || undefined,
        longitude: manualForm.longitude || undefined,
        locationAddress: manualForm.locationAddress || undefined,
      }

      await expenseApi.create(data)
      await fetchExpenses()
      setIsDialogOpen(false)
      resetManualForm()
      setReceiptData(null)
      setReceiptFile(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await expenseApi.delete(id)
      await fetchExpenses()
      if (selectedDay) {
        const updatedExpenses = selectedDay.expenses.filter(e => e.id !== id)
        if (updatedExpenses.length > 0) {
          setSelectedDay({
            ...selectedDay,
            expenses: updatedExpenses,
            total: updatedExpenses.reduce((sum, e) => sum + Number(e.amount), 0),
          })
        } else {
          setIsDayDialogOpen(false)
          setSelectedDay(null)
        }
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const resetManualForm = () => {
    setManualForm({
      categoryId: '',
      amount: '',
      description: '',
      paymentMethod: 'cash',
      bankName: '',
      expenseDate: new Date().toISOString().split('T')[0],
      expenseTime: new Date().toTimeString().slice(0, 5),
      latitude: '',
      longitude: '',
      locationAddress: '',
    })
    setError('')
  }

  const openDialog = () => {
    resetManualForm()
    setReceiptData(null)
    setReceiptFile(null)
    setActiveTab('manual')
    setIsDialogOpen(true)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-MY', {
      style: 'currency',
      currency: 'MYR',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  }

  // Helper to get today's date in YYYY-MM-DD format in local timezone
  const getTodayDate = (): string => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const getReceiptUrl = (filePath: string) => {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
    return `${API_BASE_URL}/api/receipts/view?filePath=${encodeURIComponent(filePath)}`
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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
              <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
              <p className="text-muted-foreground mt-1">
                Track and manage your expenses
              </p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openDialog} className="gap-2">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add Expense</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Expense</DialogTitle>
                  <DialogDescription>
                    Add an expense manually or upload a receipt
                  </DialogDescription>
                </DialogHeader>

                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'manual' | 'receipt')} className="mt-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                    <TabsTrigger value="receipt">Upload Receipt</TabsTrigger>
                  </TabsList>

                  {/* Manual Entry Tab */}
                  <TabsContent value="manual" className="space-y-4 mt-4">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Select
                          value={manualForm.categoryId}
                          onValueChange={(v) => setManualForm({ ...manualForm, categoryId: v })}
                        >
                          <SelectTrigger id="category">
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
                        <Label htmlFor="amount">Amount (RM) *</Label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="amount"
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={manualForm.amount}
                            onChange={(e) => setManualForm({ ...manualForm, amount: e.target.value })}
                            className="pl-9"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Input
                        id="description"
                        placeholder="e.g., Lunch at cafe"
                        value={manualForm.description}
                        onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Payment Method</Label>
                      <Select
                        value={manualForm.paymentMethod}
                        onValueChange={(v) => setManualForm({ ...manualForm, paymentMethod: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="bank">Bank Transfer/Card</SelectItem>
                          <SelectItem value="ewallet">E-Wallet</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {manualForm.paymentMethod === 'bank' && (
                      <div className="space-y-2">
                        <Label htmlFor="bankName">Bank Name</Label>
                        <Input
                          id="bankName"
                          placeholder="e.g., Maybank, CIMB"
                          value={manualForm.bankName}
                          onChange={(e) => setManualForm({ ...manualForm, bankName: e.target.value })}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="date">Date</Label>
                        <div className="relative">
                          <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="date"
                            type="date"
                            value={manualForm.expenseDate}
                            onChange={(e) => setManualForm({ ...manualForm, expenseDate: e.target.value })}
                            className="pl-9"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="time">Time</Label>
                        <div className="relative">
                          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="time"
                            type="time"
                            value={manualForm.expenseTime}
                            onChange={(e) => setManualForm({ ...manualForm, expenseTime: e.target.value })}
                            className="pl-9"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Location</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={getCurrentLocation}
                          disabled={isGettingLocation}
                          className="gap-1"
                        >
                          <MapPinIcon className="h-3 w-3" />
                          {isGettingLocation ? 'Getting...' : 'Auto-detect'}
                        </Button>
                      </div>
                      <Input
                        placeholder="Address or coordinates"
                        value={manualForm.locationAddress}
                        onChange={(e) => setManualForm({ ...manualForm, locationAddress: e.target.value })}
                      />
                      <input type="hidden" value={manualForm.latitude} />
                      <input type="hidden" value={manualForm.longitude} />
                    </div>

                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        disabled={isSubmitting}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleManualSubmit} disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          'Save Expense'
                        )}
                      </Button>
                    </DialogFooter>
                  </TabsContent>

                  {/* Receipt Upload Tab */}
                  <TabsContent value="receipt" className="space-y-4 mt-4">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    {!receiptData ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="receipt">Receipt PDF</Label>
                          <div className="flex items-center gap-2">
                            <Input
                              id="receipt"
                              type="file"
                              accept=".pdf"
                              onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                              disabled={isUploading}
                            />
                            <Button
                              type="button"
                              onClick={handleReceiptUpload}
                              disabled={!receiptFile || isUploading}
                              size="icon"
                            >
                              {isUploading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Upload className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Upload a bank receipt PDF to automatically extract expense details
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-4">
                        <Alert>
                          <Check className="h-4 w-4" />
                          <AlertDescription>Receipt processed successfully!</AlertDescription>
                        </Alert>

                        <Card>
                          <CardHeader>
                            <CardTitle className="text-base">Extracted Details</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Amount:</span>
                              <span className="font-semibold">RM {receiptData.amount}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Recipient:</span>
                              <span>{receiptData.recipientName}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Bank:</span>
                              <span>{receiptData.bankName}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Date:</span>
                              <span>{receiptData.date}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Time:</span>
                              <span>{receiptData.time}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Reference:</span>
                              <span className="text-xs">{receiptData.referenceId}</span>
                            </div>
                          </CardContent>
                        </Card>

                        <div className="space-y-2">
                          <Label htmlFor="category-receipt">Category *</Label>
                          <Select
                            value={manualForm.categoryId}
                            onValueChange={(v) => setManualForm({ ...manualForm, categoryId: v })}
                          >
                            <SelectTrigger id="category-receipt">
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
                          <Label htmlFor="description-receipt">Description</Label>
                          <Input
                            id="description-receipt"
                            placeholder="Add a description (optional)"
                            value={manualForm.description || receiptData.recipientName}
                            onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
                          />
                          <p className="text-xs text-muted-foreground">
                            Pre-filled with recipient name. You can edit or change it.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label>Location</Label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={getCurrentLocation}
                              disabled={isGettingLocation}
                              className="gap-1"
                            >
                              <MapPinIcon className="h-3 w-3" />
                              {isGettingLocation ? 'Getting...' : 'Auto-detect'}
                            </Button>
                          </div>
                          <Input
                            placeholder="Add location (optional)"
                            value={manualForm.locationAddress}
                            onChange={(e) => setManualForm({ ...manualForm, locationAddress: e.target.value })}
                          />
                          <input type="hidden" value={manualForm.latitude} />
                          <input type="hidden" value={manualForm.longitude} />
                        </div>

                        <DialogFooter>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setReceiptData(null)
                              setReceiptFile(null)
                              setManualForm(prev => ({ ...prev, description: '', locationAddress: '', latitude: '', longitude: '' }))
                            }}
                            disabled={isSubmitting}
                          >
                            Cancel
                          </Button>
                          <Button onClick={handleCreateFromReceipt} disabled={isSubmitting || !manualForm.categoryId}>
                            {isSubmitting ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              'Create Expense'
                            )}
                          </Button>
                        </DialogFooter>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
          </div>

          {/* Error Alert */}
          {error && !isDialogOpen && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Calendar View */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Expense Calendar</CardTitle>
                    <CardDescription>View your expenses by day</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => navigateMonth('prev')}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="min-w-[150px] text-center font-medium">
                      {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => navigateMonth('next')}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Week day headers */}
                  {weekDays.map((day) => (
                    <div key={day} className="p-2 text-center text-sm font-medium text-muted-foreground">
                      {day}
                    </div>
                  ))}

                  {/* Calendar days */}
                  {calendarDays.map(({ date, day, isCurrentMonth }) => {
                    const dayExpenses = expensesByDate[date]
                    const hasExpenses = dayExpenses && dayExpenses.expenses.length > 0
                    const isToday = date === getTodayDate()

                    return (
                      <button
                        key={date}
                        onClick={() => hasExpenses && handleDayClick(date)}
                        className={`
                          min-h-[80px] p-2 rounded-lg border transition-all
                          ${isCurrentMonth ? 'bg-background' : 'bg-muted/30'}
                          ${hasExpenses ? 'cursor-pointer hover:bg-accent hover:shadow-md' : 'cursor-default'}
                          ${isToday ? 'ring-2 ring-primary' : ''}
                        `}
                      >
                        <div className={`text-sm font-medium ${isCurrentMonth ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {day}
                        </div>
                        {hasExpenses && (
                          <div className="mt-1">
                            <div className="text-xs font-semibold text-primary">
                              {formatCurrency(dayExpenses.total)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {dayExpenses.expenses.length} {dayExpenses.expenses.length === 1 ? 'item' : 'items'}
                            </div>
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Empty State */}
                {expenses.length === 0 && (
                  <div className="text-center py-12">
                    <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No expenses yet</h3>
                    <p className="text-muted-foreground text-center mb-4">
                      Start tracking your expenses by adding your first one.
                    </p>
                    <Button onClick={openDialog} className="gap-2">
                      <Plus className="h-4 w-4" />
                      Add Expense
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Day Detail Dialog */}
        <Dialog open={isDayDialogOpen} onOpenChange={setIsDayDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedDay && formatDate(selectedDay.date)}</DialogTitle>
              <DialogDescription>
                {selectedDay && `${selectedDay.expenses.length} expense${selectedDay.expenses.length > 1 ? 's' : ''} totaling ${formatCurrency(selectedDay.total)}`}
              </DialogDescription>
            </DialogHeader>

            {selectedDay && (
              <div className="space-y-3 mt-4">
                {selectedDay.expenses.map((expense) => (
                  <Card key={expense.id} className="overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Badge variant="secondary">{expense.category.name}</Badge>
                            {expense.paymentMethod && (
                              <Badge variant="outline" className="text-xs">
                                {expense.paymentMethod}
                              </Badge>
                            )}
                            {expense.bankName && (
                              <Badge variant="outline" className="text-xs">
                                {expense.bankName}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-baseline gap-2 mb-2">
                            <h3 className="text-xl font-bold">
                              {formatCurrency(Number(expense.amount))}
                            </h3>
                          </div>

                          {expense.description && (
                            <p className="text-sm text-muted-foreground mb-2">{expense.description}</p>
                          )}

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {expense.expenseTime && (
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {expense.expenseTime}
                              </div>
                            )}
                            {expense.locationAddress && (
                              <div className="flex items-center gap-1 truncate max-w-[200px]">
                                <MapPin className="h-3 w-3" />
                                {expense.locationAddress}
                              </div>
                            )}
                            {expense.referenceId && (
                              <div>Ref: {expense.referenceId}</div>
                            )}
                          </div>

                          {expense.referenceId && (
                            <div className="mt-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(getReceiptUrl(expense.referenceId!), '_blank')}
                                className="gap-1"
                              >
                                <File className="h-3 w-3" />
                                View Receipt
                                <ExternalLink className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(expense.id)}
                          className="text-destructive hover:text-destructive flex-shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </ProtectedRoute>
  )
}
