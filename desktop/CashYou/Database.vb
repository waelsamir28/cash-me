Imports System.IO
Imports Microsoft.Data.Sqlite

Namespace CashYou
    Public Class Product
        Public Property Id As Integer
        Public Property Code As String = ""
        Public Property Name As String = ""
        Public Property Unit As String = "قطعة"
        Public Property Price As Double
        Public Property Stock As Double
    End Class

    Public Class InvoiceLine
        Public Property ProductId As Integer
        Public Property Name As String = ""
        Public Property Unit As String = "قطعة"
        Public Property Quantity As Double
        Public Property Price As Double
        Public ReadOnly Property Total As Double
            Get
                Return Quantity * Price
            End Get
        End Property
    End Class

    Public NotInheritable Class Database
        Private Shared ReadOnly Folder As String = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CASHYOU")
        Private Shared ReadOnly DbPath As String = Path.Combine(Folder, "cashyou.db")
        Private Shared ReadOnly ConnectionString As String = $"Data Source={DbPath}"

        Public Shared Sub Initialize()
            Directory.CreateDirectory(Folder)
            Using connection As New SqliteConnection(ConnectionString)
                connection.Open()
                Using command = connection.CreateCommand()
                    command.CommandText = "CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL, unit TEXT NOT NULL, price REAL NOT NULL, stock REAL NOT NULL); CREATE TABLE IF NOT EXISTS invoices (id INTEGER PRIMARY KEY AUTOINCREMENT, number INTEGER NOT NULL, net REAL NOT NULL, paid REAL NOT NULL, created_at TEXT NOT NULL, user_name TEXT NOT NULL); CREATE TABLE IF NOT EXISTS invoice_items (id INTEGER PRIMARY KEY AUTOINCREMENT, invoice_id INTEGER NOT NULL, product_id INTEGER NOT NULL, name TEXT NOT NULL, quantity REAL NOT NULL, price REAL NOT NULL, total REAL NOT NULL);"
                    command.ExecuteNonQuery()
                    command.CommandText = "SELECT COUNT(*) FROM products"
                    If CInt(command.ExecuteScalar()) = 0 Then
                        Dim names = {"أرز مصري فاخر", "سكر ناعم", "زيت عباد الشمس", "مكرونة إسباجتي", "مكرونة أقلام", "دقيق فاخر", "عدس أصفر", "فول مدشوش", "صلصة طماطم", "تونة قطع", "شاي فتلة", "قهوة سريعة التحضير", "مياه معدنية", "عصير برتقال", "مشروب غازي كولا", "لبن كامل الدسم", "زبادي طبيعي", "جبنة مثلثات", "شوكولاتة بالبندق", "بسكويت شاي"}
                        Dim prices = {42.0, 38.0, 105.0, 18.0, 18.0, 32.0, 58.0, 32.0, 28.0, 72.0, 95.0, 145.0, 10.0, 25.0, 30.0, 38.0, 12.0, 58.0, 25.0, 15.0}
                        For index = 0 To names.Length - 1
                            command.CommandText = "INSERT INTO products (id, code, name, unit, price, stock) VALUES ($id, $code, $name, 'قطعة', $price, 100)"
                            command.Parameters.Clear()
                            command.Parameters.AddWithValue("$id", index + 1)
                            command.Parameters.AddWithValue("$code", (1001 + index).ToString())
                            command.Parameters.AddWithValue("$name", names(index))
                            command.Parameters.AddWithValue("$price", prices(index))
                            command.ExecuteNonQuery()
                        Next
                    End If
                End Using
            End Using
        End Sub

        Public Shared Function GetProducts() As List(Of Product)
            Dim result As New List(Of Product)
            Using connection As New SqliteConnection(ConnectionString)
                connection.Open()
                Using command = connection.CreateCommand()
                    command.CommandText = "SELECT id, code, name, unit, price, stock FROM products ORDER BY name"
                    Using reader = command.ExecuteReader()
                        While reader.Read()
                            result.Add(New Product With {.Id = reader.GetInt32(0), .Code = reader.GetString(1), .Name = reader.GetString(2), .Unit = reader.GetString(3), .Price = reader.GetDouble(4), .Stock = reader.GetDouble(5)})
                        End While
                    End Using
                End Using
            End Using
            Return result
        End Function

        Public Shared Function SaveSale(lines As List(Of InvoiceLine), paid As Double, userName As String) As Integer
            Using connection As New SqliteConnection(ConnectionString)
                connection.Open()
                Using transaction = connection.BeginTransaction()
                    Dim number As Integer
                    Using command = connection.CreateCommand()
                        command.Transaction = transaction
                        command.CommandText = "SELECT COALESCE(MAX(number), 4015) + 1 FROM invoices"
                        number = CInt(command.ExecuteScalar())
                        Dim net = lines.Sum(Function(line) line.Total)
                        command.CommandText = "INSERT INTO invoices (number, net, paid, created_at, user_name) VALUES ($number, $net, $paid, $created, $user); SELECT last_insert_rowid();"
                        command.Parameters.AddWithValue("$number", number)
                        command.Parameters.AddWithValue("$net", net)
                        command.Parameters.AddWithValue("$paid", paid)
                        command.Parameters.AddWithValue("$created", DateTime.Now.ToString("s"))
                        command.Parameters.AddWithValue("$user", userName)
                        Dim invoiceId = CLng(command.ExecuteScalar())
                        For Each line In lines
                            command.Parameters.Clear()
                            command.CommandText = "UPDATE products SET stock = stock - $quantity WHERE id = $id AND stock >= $quantity"
                            command.Parameters.AddWithValue("$quantity", line.Quantity)
                            command.Parameters.AddWithValue("$id", line.ProductId)
                            If command.ExecuteNonQuery() = 0 Then Throw New InvalidOperationException($"الرصيد المتاح من {line.Name} غير كافٍ")
                            command.Parameters.Clear()
                            command.CommandText = "INSERT INTO invoice_items (invoice_id, product_id, name, quantity, price, total) VALUES ($invoice, $product, $name, $quantity, $price, $total)"
                            command.Parameters.AddWithValue("$invoice", invoiceId)
                            command.Parameters.AddWithValue("$product", line.ProductId)
                            command.Parameters.AddWithValue("$name", line.Name)
                            command.Parameters.AddWithValue("$quantity", line.Quantity)
                            command.Parameters.AddWithValue("$price", line.Price)
                            command.Parameters.AddWithValue("$total", line.Total)
                            command.ExecuteNonQuery()
                        Next
                    End Using
                    transaction.Commit()
                    Return number
                End Using
            End Using
        End Function
    End Class
End Namespace
