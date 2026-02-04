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
  Calendar,
  Clock,
  MapPin,
  Receipt,
  Trash2,
  FileText,
  Upload,
  MapPin as MapPinIcon,
  Check,
} from 'lucide-react'

export const Route = createFileRoute('/expenses')({
  component: ExpensesComponent,
})

function ExpensesComponent() {
  const { isAuthenticated } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'manual' | 'receipt'>('manual')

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
      // Convert time from "11:53 AM" format to "11:53" format
      const convertTimeFormat = (timeStr: string): string => {
        const [time, period] = timeStr.split(' ')
        if (!period) return timeStr // Already in correct format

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
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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

          {/* Expenses List */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : expenses.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No expenses yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Start tracking your expenses by adding your first one.
                </p>
                <Button onClick={openDialog} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Expense
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {expenses.map((expense) => (
                <Card key={expense.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="secondary">{expense.category.name}</Badge>
                          {expense.paymentMethod && (
                            <Badge variant="outline" className="text-xs">
                              {expense.paymentMethod}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <h3 className="text-xl font-semibold">
                            {formatCurrency(expense.amount)}
                          </h3>
                          {expense.description && (
                            <p className="text-muted-foreground">{expense.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {expense.expenseDate}
                          </div>
                          {expense.expenseTime && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {expense.expenseTime}
                            </div>
                          )}
                          {expense.locationAddress && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate max-w-[200px]">{expense.locationAddress}</span>
                            </div>
                          )}
                        </div>
                        {expense.referenceId && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Ref: {expense.referenceId}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(expense.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </ProtectedRoute>
  )
}
