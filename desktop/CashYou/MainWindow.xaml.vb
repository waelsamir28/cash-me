Imports System.Collections.ObjectModel
Imports System.Globalization
Imports System.Windows
Imports System.Windows.Controls

Namespace CashYou
    Partial Class MainWindow
        Private ReadOnly lines As New ObservableCollection(Of InvoiceLine)
        Private products As List(Of Product) = New List(Of Product)

        Private Sub Window_Loaded(sender As Object, e As RoutedEventArgs)
            Try
                Database.Initialize()
                LoadCatalog()
                InvoiceGrid.ItemsSource = lines
            Catch ex As Exception
                MessageBox.Show($"تعذر تجهيز قاعدة البيانات: {ex.Message}", "CASH YOU", MessageBoxButton.OK, MessageBoxImage.Error)
                ConnectionStatus.Text = "● النظام غير متصل"
            End Try
        End Sub

        Private Sub LoadCatalog()
            products = Database.GetProducts()
            ProductPicker.ItemsSource = products
            CatalogStatus.Text = $"النظام جاهز — {products.Count} صنف مسجل في قاعدة SQLite المحلية"
        End Sub

        Private Sub Home_Click(sender As Object, e As RoutedEventArgs)
            HomeView.Visibility = Visibility.Visible
            InvoiceView.Visibility = Visibility.Collapsed
        End Sub

        Private Sub Sale_Click(sender As Object, e As RoutedEventArgs)
            HomeView.Visibility = Visibility.Collapsed
            InvoiceView.Visibility = Visibility.Visible
        End Sub

        Private Sub NewInvoice_Click(sender As Object, e As RoutedEventArgs)
            lines.Clear()
            PaidBox.Text = "0"
            Sale_Click(sender, e)
            UpdateTotals()
        End Sub

        Private Sub Product_Selected(sender As Object, e As SelectionChangedEventArgs)
            Dim selected = TryCast(ProductPicker.SelectedItem, Product)
            If selected Is Nothing Then Return
            Dim existing = lines.FirstOrDefault(Function(line) line.ProductId = selected.Id)
            If existing IsNot Nothing Then
                If existing.Quantity + 1 > selected.Stock Then
                    MessageBox.Show("الرصيد المتاح غير كافٍ", "CASH YOU")
                Else
                    existing.Quantity += 1
                    InvoiceGrid.Items.Refresh()
                End If
            ElseIf selected.Stock > 0 Then
                lines.Add(New InvoiceLine With {.ProductId = selected.Id, .Name = selected.Name, .Unit = selected.Unit, .Quantity = 1, .Price = selected.Price})
            Else
                MessageBox.Show("نفد رصيد هذا الصنف", "CASH YOU")
            End If
            ProductPicker.SelectedIndex = -1
            UpdateTotals()
        End Sub

        Private Function PaidAmount() As Double
            Dim amount As Double
            If Double.TryParse(PaidBox.Text, NumberStyles.Any, CultureInfo.CurrentCulture, amount) Then Return Math.Max(0, amount)
            If Double.TryParse(PaidBox.Text, NumberStyles.Any, CultureInfo.InvariantCulture, amount) Then Return Math.Max(0, amount)
            Return 0
        End Function

        Private Sub UpdateTotals()
            If NetText Is Nothing OrElse RemainingText Is Nothing OrElse PaidBox Is Nothing Then Return
            Dim net = lines.Sum(Function(line) line.Total)
            NetText.Text = net.ToString("N2")
            RemainingText.Text = Math.Max(0, net - PaidAmount()).ToString("N2")
        End Sub

        Private Sub Paid_TextChanged(sender As Object, e As TextChangedEventArgs)
            UpdateTotals()
        End Sub

        Private Sub FullPaid_Click(sender As Object, e As RoutedEventArgs)
            PaidBox.Text = lines.Sum(Function(line) line.Total).ToString(CultureInfo.InvariantCulture)
            UpdateTotals()
        End Sub

        Private Sub Save_Click(sender As Object, e As RoutedEventArgs)
            If lines.Count = 0 Then
                MessageBox.Show("أضف صنفاً واحداً على الأقل", "CASH YOU")
                Return
            End If
            Try
                Dim number = Database.SaveSale(lines.ToList(), PaidAmount(), "م. وائل الجمال")
                MessageBox.Show($"تم حفظ الفاتورة رقم {number} بنجاح", "CASH YOU", MessageBoxButton.OK, MessageBoxImage.Information)
                lines.Clear()
                PaidBox.Text = "0"
                LoadCatalog()
                UpdateTotals()
            Catch ex As Exception
                MessageBox.Show(ex.Message, "تعذر حفظ الفاتورة", MessageBoxButton.OK, MessageBoxImage.Error)
            End Try
        End Sub

        Private Sub Fullscreen_Click(sender As Object, e As RoutedEventArgs)
            WindowState = If(WindowState = WindowState.Maximized, WindowState.Normal, WindowState.Maximized)
        End Sub
    End Class
End Namespace
