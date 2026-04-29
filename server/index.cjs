const express = require('express');
const sql = require('mssql');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Bypass-Tunnel-Reminder'] }));
app.use(express.json());

const config = {
    user: process.env.DB_USER || 'admincicto',
    password: process.env.DB_PASSWORD || '1Kutob10',
    server: process.env.DB_SERVER || 'alterdb.database.windows.net',
    database: process.env.DB_NAME || 'DBTesting',
    port: 1433,
    options: {
        encrypt: true,
        trustServerCertificate: false
    }
};


async function checkConnection() {
    try {
        await sql.connect(config);
        console.log("✅ Connected to Database successfully");
        return { success: true, message: "Connected to Database" };
    } catch (err) {
        console.error("❌ Database Connection Error:", err.message);
        return { success: false, message: err.message };
    }
}

app.get('/api/check-db', async (req, res) => {
    const status = await checkConnection();
    if (status.success) {
        res.json(status);
    } else {
        res.status(500).json(status);
    }
});

app.get('/', (req, res) => {
    res.send('🚀 API is running successfully!');
});

// --- USER MANAGEMENT ---

app.get('/api/users', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT UserID, Username, FullName, Role, IsActive FROM Users');
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.post('/api/users', async (req, res) => {
    const { username, password, fullName, role, isActive } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('username', sql.NVarChar, username);
        request.input('password', sql.NVarChar, password);
        request.input('fullName', sql.NVarChar, fullName);
        request.input('role', sql.NVarChar, role);
        request.input('isActive', sql.Bit, isActive ? 1 : 0);
        await request.query('INSERT INTO Users (Username, Password, FullName, Role, IsActive) VALUES (@username, @password, @fullName, @role, @isActive)');
        res.json({ success: true, message: 'User successfully created' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.put('/api/users/:id', async (req, res) => {
    const { id } = req.params;
    const { username, fullName, password } = req.body;
    try {
        if (!password) return res.status(400).json({ success: false, message: 'Password is required' });
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        request.input('username', sql.NVarChar, username);
        const checkResult = await request.query('SELECT UserID FROM Users WHERE Username = @username AND UserID != @id');
        if (checkResult.recordset.length > 0) return res.status(400).json({ success: false, message: 'Username is already taken' });

        request.input('fullName', sql.NVarChar, fullName);
        request.input('password', sql.NVarChar, password);
        await request.query('UPDATE Users SET Username = @username, FullName = @fullName, Password = @password WHERE UserID = @id');
        res.json({ success: true, message: 'User updated successfully' });
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.patch('/api/users/:id/role', async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        request.input('role', sql.NVarChar, role);
        await request.query('UPDATE Users SET Role = @role WHERE UserID = @id');
        res.json({ success: true, message: 'User role updated successfully' });
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('username', sql.NVarChar, username);
        request.input('password', sql.NVarChar, password);
        const result = await request.query('SELECT UserID, Role, IsActive FROM Users WHERE Username = @username AND Password = @password');
        if (result.recordset.length > 0) {
            const user = result.recordset[0];
            if (user.IsActive) {
                let internalRole = user.Role.toLowerCase();
                if (internalRole === 'admin') internalRole = 'admin';
                else if (internalRole === 'warehouse staff') internalRole = 'warehouse';
                else if (internalRole === 'pharmacy staff') internalRole = 'pharmacy';
                res.json({ success: true, userId: user.UserID, role: internalRole });
            } else {
                res.status(401).json({ success: false, message: 'Account is inactive' });
            }
        } else {
            res.status(401).json({ success: false, message: 'Invalid username or password' });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

// --- MEDICINE & STOCK REQUESTS ---

app.get('/api/medicines', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT m.MedicineID, m.ProductName, m.GenericName, m.BrandName, m.Dosage, m.Form, m.Description,
                   m.UnitID, mu.UnitName, m.CategoryID, mc.CategoryName,
                   ISNULL((SELECT TOP 1 Price FROM Pharmacy_Stocks WHERE MedicineID = m.MedicineID AND Quantity > 0 ORDER BY ExpiryDate ASC), 0) as Price,
                   ISNULL((SELECT SUM(Quantity) FROM Pharmacy_Stocks WHERE MedicineID = m.MedicineID), 0) as TotalStock
            FROM Medicines m
            JOIN Medicine_Unit mu ON m.UnitID = mu.UnitID
            LEFT JOIN Medicine_Category mc ON m.CategoryID = mc.CategoryID
            WHERE m.IsActive = 1
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/medicine-categories', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT CategoryID, CategoryName FROM Medicine_Category ORDER BY CategoryName');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/medicine-units', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT UnitID, UnitName FROM Medicine_Unit WHERE IsActive = 1');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.post('/api/stock-request', async (req, res) => {
    const { userId, remarks, items } = req.body;
    try {
        await sql.connect(config);
        const transaction = new sql.Transaction();
        await transaction.begin();
        try {
            const request = new sql.Request(transaction);
            request.input('userId', sql.Int, userId);
            request.input('remarks', sql.NVarChar, remarks);
            const srResult = await request.query('INSERT INTO Stock_Request (RequestedBy, Remarks, Status) OUTPUT INSERTED.RequestID VALUES (@userId, @remarks, \'Pending\')');
            const requestId = srResult.recordset[0].RequestID;
            for (const item of items) {
                const detRequest = new sql.Request(transaction);
                detRequest.input('requestId', sql.Int, requestId);
                detRequest.input('medicineId', sql.Int, item.medicineId);
                detRequest.input('quantity', sql.Int, item.quantity);
                detRequest.input('unitId', sql.Int, item.unitId);
                await detRequest.query('INSERT INTO Stock_Request_Details (RequestID, MedicineID, QuantityRequested, UnitID) VALUES (@requestId, @medicineId, @quantity, @unitId)');
            }
            await transaction.commit();
            res.json({ success: true, requestId });
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/stock-requests', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT sr.*, u.FullName as RequesterName 
            FROM Stock_Request sr 
            JOIN Users u ON sr.RequestedBy = u.UserID 
            ORDER BY sr.RequestDate DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/stock-request/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        const mainResult = await request.query('SELECT sr.*, u.FullName as RequesterName FROM Stock_Request sr JOIN Users u ON sr.RequestedBy = u.UserID WHERE sr.RequestID = @id');
        if (mainResult.recordset.length === 0) return res.status(404).json({ message: 'Request not found' });
        const detailsResult = await request.query('SELECT srd.*, m.ProductName, m.GenericName, mu.UnitName, mc.CategoryName FROM Stock_Request_Details srd JOIN Medicines m ON srd.MedicineID = m.MedicineID JOIN Medicine_Unit mu ON srd.UnitID = mu.UnitID LEFT JOIN Medicine_Category mc ON m.CategoryID = mc.CategoryID WHERE srd.RequestID = @id');
        res.json({ ...mainResult.recordset[0], details: detailsResult.recordset });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.patch('/api/stock-request/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        request.input('status', sql.NVarChar, status);
        await request.query('UPDATE Stock_Request SET Status = @status WHERE RequestID = @id');
        res.json({ success: true, message: `Request status updated to ${status}` });
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

// --- WAREHOUSE ENDPOINTS ---

app.get('/api/warehouse/pending-requests', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT 
                sr.RequestID, 
                srd.MedicineID,
                u.FullName as RequesterName, 
                m.ProductName as ItemName, 
                srd.QuantityRequested, 
                sr.RequestDate, 
                sr.Status,
                'Medium' as Priority
            FROM Stock_Request sr
            JOIN Users u ON sr.RequestedBy = u.UserID
            JOIN Stock_Request_Details srd ON sr.RequestID = srd.RequestID
            JOIN Medicines m ON srd.MedicineID = m.MedicineID
            WHERE sr.Status = 'Pending'
            ORDER BY sr.RequestDate DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/warehouse/medicine/:id/lots', async (req, res) => {
    const { id } = req.params;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        const result = await request.query(`
            SELECT ws.*, mu.UnitName 
            FROM Warehouse_Stocks ws 
            JOIN Medicine_Unit mu ON ws.UnitID = mu.UnitID 
            WHERE ws.MedicineID = @id AND ws.Quantity > 0
            ORDER BY ws.ExpiryDate ASC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.post('/api/warehouse/approve-request-item', async (req, res) => {
    const { requestId, medicineId, quantity, lotNumber, userId } = req.body;
    try {
        await sql.connect(config);
        const transaction = new sql.Transaction();
        await transaction.begin();
        try {
            // 1. Get stock info
            const reqStock = new sql.Request(transaction);
            reqStock.input('mid', sql.Int, medicineId);
            reqStock.input('lot', sql.NVarChar, lotNumber);
            const stockRes = await reqStock.query('SELECT * FROM Warehouse_Stocks WHERE MedicineID=@mid AND LotNumber=@lot');
            const stock = stockRes.recordset[0];
            
            if (!stock || stock.Quantity < quantity) {
                throw new Error('Insufficient stock in selected lot');
            }

            // 2. Deduct from Warehouse_Stocks
            const reqDeduct = new sql.Request(transaction);
            reqDeduct.input('mid', sql.Int, medicineId);
            reqDeduct.input('lot', sql.NVarChar, lotNumber);
            reqDeduct.input('qty', sql.Int, quantity);
            await reqDeduct.query('UPDATE Warehouse_Stocks SET Quantity = Quantity - @qty WHERE MedicineID=@mid AND LotNumber=@lot');

            // 3. Add to Pharmacy_Stocks
            const reqPharmacy = new sql.Request(transaction);
            reqPharmacy.input('mid', sql.Int, medicineId);
            reqPharmacy.input('lot', sql.NVarChar, lotNumber);
            reqPharmacy.input('qty', sql.Int, quantity);
            reqPharmacy.input('unitId', sql.Int, stock.UnitID);
            reqPharmacy.input('expiry', sql.Date, stock.ExpiryDate);
            
            await reqPharmacy.query(`
                IF EXISTS (SELECT * FROM Pharmacy_Stocks WHERE MedicineID=@mid AND LotNumber=@lot)
                    UPDATE Pharmacy_Stocks SET Quantity = Quantity + @qty WHERE MedicineID=@mid AND LotNumber=@lot
                ELSE
                    INSERT INTO Pharmacy_Stocks (MedicineID, Quantity, UnitID, LotNumber, ExpiryDate, DateReceived) 
                    VALUES (@mid, @qty, @unitId, @lot, @expiry, GETDATE())
            `);

            // 4. Update Stock_Request status to 'Approved'
            const reqStatus = new sql.Request(transaction);
            reqStatus.input('rid', sql.Int, requestId);
            await reqStatus.query('UPDATE Stock_Request SET Status = \'Approved\' WHERE RequestID = @rid');

            await transaction.commit();
            res.json({ success: true, message: 'Request approved and stock moved successfully' });
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: err.message || 'Database error' });
    }
});

app.get('/api/warehouse/inventory', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT ws.*, m.ProductName, mu.UnitName as Unit FROM Warehouse_Stocks ws JOIN Medicines m ON ws.MedicineID = m.MedicineID JOIN Medicine_Unit mu ON ws.UnitID = mu.UnitID ORDER BY m.ProductName');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.post('/api/warehouse/receive', async (req, res) => {
    const { drNumber, supplierName, dateDelivered, remarks, receivedBy, items } = req.body;
    try {
        await sql.connect(config);
        const transaction = new sql.Transaction();
        await transaction.begin();
        try {
            const req1 = new sql.Request(transaction);
            req1.input('drNumber', sql.NVarChar, drNumber);
            req1.input('drDate', sql.Date, dateDelivered);
            req1.input('supplierName', sql.NVarChar, supplierName || '');
            req1.input('receivedBy', sql.NVarChar, receivedBy || '');
            req1.input('remarks', sql.NVarChar, remarks || '');
            const recResult = await req1.query('INSERT INTO DR_Header (DR_Number, DR_Date, SupplierName, ReceivedBy, Remarks) OUTPUT INSERTED.DR_ID VALUES (@drNumber, @drDate, @supplierName, @receivedBy, @remarks)');
            const drId = recResult.recordset[0].DR_ID;
            for (const item of items) {
                if (!item.medicineId) continue;
                const req2 = new sql.Request(transaction);
                req2.input('drId', sql.Int, drId);
                req2.input('medicineId', sql.Int, item.medicineId);
                req2.input('quantity', sql.Int, item.quantity || 0);
                req2.input('lotNumber', sql.NVarChar, item.lotNumber || '');
                req2.input('expiryDate', sql.Date, item.expiryDate || null);
                req2.input('price', sql.Decimal(18, 2), item.price || 0);
                await req2.query('INSERT INTO DR_Items (DR_ID, MedicineID, QuantityReceived, LotNumber, ExpiryDate, Price) VALUES (@drId, @medicineId, @quantity, @lotNumber, @expiryDate, @price)');
                const req3 = new sql.Request(transaction);
                req3.input('medicineId', sql.Int, item.medicineId);
                req3.input('unitId', sql.Int, item.unitId || null);
                req3.input('quantity', sql.Int, item.quantity || 0);
                req3.input('lotNumber', sql.NVarChar, item.lotNumber || '');
                req3.input('expiryDate', sql.Date, item.expiryDate || null);
                req3.input('price', sql.Decimal(18, 2), item.price || 0);
                await req3.query('IF EXISTS (SELECT * FROM Warehouse_Stocks WHERE MedicineID=@medicineId AND LotNumber=@lotNumber) UPDATE Warehouse_Stocks SET Quantity=Quantity+@quantity, Price=@price WHERE MedicineID=@medicineId AND LotNumber=@lotNumber ELSE INSERT INTO Warehouse_Stocks (MedicineID, UnitID, Quantity, LotNumber, ExpiryDate, Price) VALUES (@medicineId, @unitId, @quantity, @lotNumber, @expiryDate, @price)');
            }
            await transaction.commit();
            res.json({ success: true, drId });
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error('❌ ERR:', err);
        res.status(500).json({ success: false, message: err.message || 'Database error' });
    }
});

app.post('/api/warehouse/issue', async (req, res) => {
    const { releaseType, name, userId, items } = req.body;
    try {
        await sql.connect(config);
        const transaction = new sql.Transaction();
        await transaction.begin();
        try {
            const req1 = new sql.Request(transaction);
            req1.input('releasedTo', sql.NVarChar, name || releaseType || 'Unknown');
            req1.input('userId', sql.Int, userId);
            const relResult = await req1.query('INSERT INTO Warehouse_Bulk_Release (ReleasedTo,ReleasedBy) OUTPUT INSERTED.ReleaseID VALUES (@releasedTo,@userId)');
            const releaseId = relResult.recordset[0].ReleaseID;

            for (const item of items) {
                if (!item.medicineId) continue;
                
                // If the frontend sent specific lot allocations, use them. 
                // Otherwise, use FIFO auto-allocation.
                const allocations = item.allocations || []; 
                let remainingToIssue = item.quantity || 0;

                if (allocations.length > 0) {
                    // Manual/Specified Allocation Path
                    for (const alloc of allocations) {
                        if (alloc.quantity <= 0) continue;
                        
                        const lotInfoRes = await new sql.Request(transaction).input('mid', sql.Int, item.medicineId).input('lot', sql.NVarChar, alloc.lotNumber).query('SELECT Price, UnitID, ExpiryDate FROM Warehouse_Stocks WHERE MedicineID=@mid AND LotNumber=@lot');
                        const lotInfo = lotInfoRes.recordset[0];

                        const req2 = new sql.Request(transaction);
                        req2.input('releaseId', sql.Int, releaseId);
                        req2.input('medicineId', sql.Int, item.medicineId);
                        req2.input('quantity', sql.Int, alloc.quantity);
                        req2.input('unitId', sql.Int, lotInfo?.UnitID || null);
                        req2.input('price', sql.Decimal(18, 2), lotInfo?.Price || 0);
                        await req2.query('INSERT INTO Warehouse_Bulk_Release_Details (ReleaseID, MedicineID, Quantity, UnitID, Price) VALUES (@releaseId, @medicineId, @quantity, @unitId, @price)');

                        const req3 = new sql.Request(transaction);
                        req3.input('mid', sql.Int, item.medicineId);
                        req3.input('lot', sql.NVarChar, alloc.lotNumber);
                        req3.input('qty', sql.Int, alloc.quantity);
                        await req3.query('UPDATE Warehouse_Stocks SET Quantity = Quantity - @qty WHERE MedicineID = @mid AND LotNumber = @lot');

                        // If Pharmacy Request, update Pharmacy Stocks with the specific lot's price/expiry
                        if (releaseType === 'Pharmacy Request') {
                            const req4 = new sql.Request(transaction);
                            req4.input('medicineId', sql.Int, item.medicineId);
                            req4.input('quantity', sql.Int, alloc.quantity);
                            req4.input('unitId', sql.Int, lotInfo?.UnitID || null);
                            req4.input('lotNumber', sql.NVarChar, alloc.lotNumber);
                            req4.input('expiryDate', sql.Date, lotInfo?.ExpiryDate || null);
                            req4.input('price', sql.Decimal(18, 2), lotInfo?.Price || 0);
                            await req4.query('IF EXISTS (SELECT * FROM Pharmacy_Stocks WHERE MedicineID=@medicineId AND LotNumber=@lotNumber) UPDATE Pharmacy_Stocks SET Quantity=Quantity+@quantity, Price=@price WHERE MedicineID=@medicineId AND LotNumber=@lotNumber ELSE INSERT INTO Pharmacy_Stocks (MedicineID, Quantity, UnitID, LotNumber, ExpiryDate, DateReceived, Price) VALUES (@medicineId, @quantity, @unitId, @lotNumber, @expiryDate, GETDATE(), @price)');
                        }
                    }
                } else {
                    // Fallback to simple FIFO if no allocations provided
                    const stockReq = new sql.Request(transaction);
                    stockReq.input('mid', sql.Int, item.medicineId);
                    const lotsRes = await stockReq.query('SELECT StockID, Quantity, Price, UnitID, LotNumber, ExpiryDate FROM Warehouse_Stocks WHERE MedicineID=@mid AND Quantity > 0 ORDER BY ExpiryDate ASC');
                    
                    for (const lot of lotsRes.recordset) {
                        if (remainingToIssue <= 0) break;
                        const deductQty = Math.min(remainingToIssue, lot.Quantity);
                        
                        await new sql.Request(transaction).input('rid', sql.Int, releaseId).input('mid', sql.Int, item.medicineId).input('q', sql.Int, deductQty).input('uid', sql.Int, lot.UnitID || null).input('pr', sql.Decimal(18, 2), lot.Price || 0).query('INSERT INTO Warehouse_Bulk_Release_Details (ReleaseID, MedicineID, Quantity, UnitID, Price) VALUES (@rid, @mid, @q, @uid, @pr)');
                        await new sql.Request(transaction).input('sid', sql.Int, lot.StockID).input('q', sql.Int, deductQty).query('UPDATE Warehouse_Stocks SET Quantity = Quantity - @q WHERE StockID = @sid');

                        if (releaseType === 'Pharmacy Request') {
                            const reqP = new sql.Request(transaction);
                            reqP.input('mid', sql.Int, item.medicineId);
                            reqP.input('q', sql.Int, deductQty);
                            reqP.input('uid', sql.Int, lot.UnitID);
                            reqP.input('lot', sql.NVarChar, lot.LotNumber);
                            reqP.input('exp', sql.Date, lot.ExpiryDate);
                            reqP.input('pr', sql.Decimal(18, 2), lot.Price);
                            await reqP.query('IF EXISTS (SELECT * FROM Pharmacy_Stocks WHERE MedicineID=@mid AND LotNumber=@lot) UPDATE Pharmacy_Stocks SET Quantity=Quantity+@q, Price=@pr WHERE MedicineID=@mid AND LotNumber=@lot ELSE INSERT INTO Pharmacy_Stocks (MedicineID, Quantity, UnitID, LotNumber, ExpiryDate, DateReceived, Price) VALUES (@mid, @q, @uid, @lot, @exp, GETDATE(), @pr)');
                        }
                        remainingToIssue -= deductQty;
                    }
                    if (remainingToIssue > 0) throw new Error('Insufficient stock for ' + item.productName);
                }
            }
            await transaction.commit();
            res.json({ success: true, releaseId });
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error('❌ ERR:', err);
        res.status(500).json({ success: false, message: err.message || 'Database error' });
    }
});

// --- MEDICINE CRUD ---

app.get('/api/warehouse/medicine/:id/lots', async (req, res) => {
    const { id } = req.params;
    try {
        await sql.connect(config);
        const result = await sql.query(`SELECT LotNumber, ExpiryDate, Quantity, Price, UnitID FROM Warehouse_Stocks WHERE MedicineID = ${id} AND Quantity > 0`);
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.get('/api/pharmacy/medicine/:id/lots', async (req, res) => {
    const { id } = req.params;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        const result = await request.query(`
            SELECT LotNumber, ExpiryDate, Quantity, Price, UnitID, StockID
            FROM Pharmacy_Stocks 
            WHERE MedicineID = @id AND Quantity > 0
            ORDER BY ExpiryDate ASC
        `);
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.get('/api/medicine-categories', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT CategoryID, CategoryName FROM Medicine_Category ORDER BY CategoryName');
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.get('/api/warehouse/medicines-full', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT m.MedicineID, m.ProductName, m.GenericName, m.BrandName, m.Dosage, m.Form, m.Description, m.UnitID, mu.UnitName, m.CategoryID, mc.CategoryName, ISNULL(ws.TotalStock, 0) as TotalStock FROM Medicines m JOIN Medicine_Unit mu ON m.UnitID = mu.UnitID LEFT JOIN Medicine_Category mc ON m.CategoryID = mc.CategoryID LEFT JOIN (SELECT MedicineID, SUM(Quantity) as TotalStock FROM Warehouse_Stocks GROUP BY MedicineID) ws ON m.MedicineID = ws.MedicineID WHERE m.IsActive = 1 ORDER BY m.ProductName');
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.post('/api/medicines/add', async (req, res) => {
    const { productName, genericName, brandName, dosage, form, description, unitId, categoryId } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('productName', sql.NVarChar, productName);
        request.input('genericName', sql.NVarChar, genericName || '');
        request.input('brandName', sql.NVarChar, brandName || '');
        request.input('dosage', sql.NVarChar, dosage || '');
        request.input('form', sql.NVarChar, form || '');
        request.input('description', sql.NVarChar, description || '');
        request.input('unitId', sql.Int, unitId);
        request.input('categoryId', sql.Int, categoryId || null);
        const result = await request.query('INSERT INTO Medicines (ProductName,GenericName,BrandName,Dosage,Form,Description,UnitID,CategoryID,IsActive) OUTPUT INSERTED.MedicineID VALUES (@productName,@genericName,@brandName,@dosage,@form,@description,@unitId,@categoryId,1)');
        res.json({ success: true, medicineId: result.recordset[0].MedicineID });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.put('/api/medicines/update/:id', async (req, res) => {
    const { id } = req.params;
    const { productName, genericName, brandName, dosage, form, description, unitId, categoryId } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        request.input('productName', sql.NVarChar, productName);
        request.input('genericName', sql.NVarChar, genericName || '');
        request.input('brandName', sql.NVarChar, brandName || '');
        request.input('dosage', sql.NVarChar, dosage || '');
        request.input('form', sql.NVarChar, form || '');
        request.input('description', sql.NVarChar, description || '');
        request.input('unitId', sql.Int, unitId || null);
        request.input('categoryId', sql.Int, categoryId || null);
        await request.query('UPDATE Medicines SET ProductName=@productName,GenericName=@genericName,BrandName=@brandName,Dosage=@dosage,Form=@form,Description=@description,UnitID=@unitId,CategoryID=@categoryId WHERE MedicineID=@id');
        res.json({ success: true });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// --- PHARMACY ANALYTICS ---

app.get('/api/pharmacy/dashboard/stats', async (req, res) => {
    try {
        await sql.connect(config);
        
        // Daily Sales
        const salesRes = await sql.query(`
            SELECT ISNULL(SUM(psd.Quantity * psd.Price), 0) as DailySales
            FROM Pharmacy_Sales ps
            JOIN Pharmacy_Sales_Details psd ON ps.SaleID = psd.SaleID
            WHERE CAST(ps.SaleDate AS DATE) = CAST(GETDATE() AS DATE)
        `);
        
        // Total Transactions Today
        const transRes = await sql.query(`
            SELECT COUNT(*) as TotalTransactions
            FROM Pharmacy_Sales
            WHERE CAST(SaleDate AS DATE) = CAST(GETDATE() AS DATE)
        `);
        
        // Top Selling Medicine
        const topRes = await sql.query(`
            SELECT TOP 1 m.ProductName, SUM(psd.Quantity) as TotalQty
            FROM Pharmacy_Sales_Details psd
            JOIN Medicines m ON psd.MedicineID = m.MedicineID
            GROUP BY m.ProductName
            ORDER BY TotalQty DESC
        `);
        
        // Low Stock Count (threshold 10)
        const lowRes = await sql.query(`
            SELECT COUNT(*) as LowStockCount
            FROM (
                SELECT MedicineID, SUM(Quantity) as TotalStock
                FROM Pharmacy_Stocks
                GROUP BY MedicineID
            ) s
            WHERE s.TotalStock < 10
        `);

        res.json({
            dailySales: salesRes.recordset[0].DailySales,
            totalTransactions: transRes.recordset[0].TotalTransactions,
            topSelling: topRes.recordset[0]?.ProductName || 'None',
            lowStockCount: lowRes.recordset[0].LowStockCount
        });
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/pharmacy/dashboard/sales-trend', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT 
                FORMAT(SaleDate, 'ddd') as name,
                SUM(psd.Quantity * psd.Price) as value
            FROM Pharmacy_Sales ps
            JOIN Pharmacy_Sales_Details psd ON ps.SaleID = psd.SaleID
            WHERE SaleDate >= DATEADD(day, -7, GETDATE())
            GROUP BY FORMAT(SaleDate, 'ddd'), DATEPART(dw, SaleDate)
            ORDER BY DATEPART(dw, SaleDate)
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/pharmacy/dashboard/top-medicines', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT TOP 5 m.ProductName as name, SUM(psd.Quantity) as sales
            FROM Pharmacy_Sales_Details psd
            JOIN Medicines m ON psd.MedicineID = m.MedicineID
            GROUP BY m.ProductName
            ORDER BY sales DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/pharmacy/dashboard/recent-transactions', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT TOP 5 
                ps.SaleID as id,
                ps.SaleDate as date,
                u.FullName as cashier,
                (SELECT SUM(Quantity * Price) FROM Pharmacy_Sales_Details WHERE SaleID = ps.SaleID) as total
            FROM Pharmacy_Sales ps
            JOIN Users u ON ps.SoldBy = u.UserID
            ORDER BY ps.SaleDate DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

// --- WAREHOUSE ANALYTICS ---

app.get('/api/warehouse/dashboard/stats', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT 
                (SELECT COUNT(*) FROM Medicines WHERE IsActive = 1) as totalProducts,
                (SELECT ISNULL(SUM(Quantity), 0) FROM Warehouse_Stocks) as totalStockQty,
                (SELECT COUNT(*) FROM (SELECT MedicineID, SUM(Quantity) as qty FROM Warehouse_Stocks GROUP BY MedicineID) s WHERE s.qty < 50) as lowStockItems,
                (SELECT COUNT(*) FROM Medicines m WHERE NOT EXISTS (SELECT 1 FROM Warehouse_Stocks ws WHERE ws.MedicineID = m.MedicineID AND ws.Quantity > 0)) as outOfStock
        `);
        res.json(result.recordset[0]);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.get('/api/warehouse/dashboard/category-distribution', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT mc.CategoryName as name, COUNT(m.MedicineID) as value
            FROM Medicine_Category mc
            JOIN Medicines m ON mc.CategoryID = m.CategoryID
            GROUP BY mc.CategoryName
        `);
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.delete('/api/medicines/remove/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('id', sql.Int, id);
        await request.query('UPDATE Medicines SET IsActive=0 WHERE MedicineID=@id');
        res.json({ success: true });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.get('/api/patients', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT 
                p.*,
                (SELECT COUNT(*) FROM Pharmacy_Sales WHERE PatientID = p.PatientID) as Visits,
                (SELECT MAX(SaleDate) FROM Pharmacy_Sales WHERE PatientID = p.PatientID) as LastVisit
            FROM Patients p
            ORDER BY p.Surname, p.FirstName
        `);
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ success: false, message: 'Database error' }); }
});

app.post('/api/patients', async (req, res) => {
    const { firstName, middleName, surname, birthDate, brgy, detailedAddress, contactNo, email } = req.body;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('f', sql.NVarChar, firstName);
        request.input('m', sql.NVarChar, middleName || '');
        request.input('s', sql.NVarChar, surname);
        request.input('full', sql.NVarChar, `${surname}, ${firstName} ${middleName || ''}`.trim());
        request.input('bd', sql.Date, birthDate || null);
        request.input('brgy', sql.NVarChar, brgy);
        request.input('addr', sql.NVarChar, detailedAddress || '');
        request.input('phone', sql.NVarChar, contactNo);
        request.input('email', sql.NVarChar, email || '');

        const result = await request.query(`
            INSERT INTO Patients (FirstName, MiddleName, Surname, FullName, BirthDate, Barangay, DetailedAddress, ContactNumber, Email, DateRegistered)
            OUTPUT INSERTED.PatientID
            VALUES (@f, @m, @s, @full, @bd, @brgy, @addr, @phone, @email, GETDATE())
        `);
        
        res.json({ success: true, patientId: result.recordset[0].PatientID });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.post('/api/pharmacy/sales', async (req, res) => {
    const { userId, patientId, items } = req.body;
    try {
        await sql.connect(config);
        const transaction = new sql.Transaction();
        await transaction.begin();
        try {
            const request = new sql.Request(transaction);
            request.input('userId', sql.Int, userId);
            request.input('patientId', sql.Int, patientId || null);
            
            // 1. Insert into Pharmacy_Sales
            const saleResult = await request.query('INSERT INTO Pharmacy_Sales (SoldBy, PatientID, SaleDate) OUTPUT INSERTED.SaleID VALUES (@userId, @patientId, GETDATE())');
            const saleId = saleResult.recordset[0].SaleID;

            for (const item of items) {
                const medId = item.medicineId;
                let remainingToDeduct = item.quantity;

                // 2. Deduct from Pharmacy_Stocks
                const allocations = item.allocations || [];

                if (allocations.length > 0) {
                    for (const alloc of allocations) {
                        if (alloc.quantity <= 0) continue;

                        const stockReq = new sql.Request(transaction);
                        stockReq.input('mid', sql.Int, medId);
                        stockReq.input('lot', sql.NVarChar, alloc.lotNumber);
                        const stockRes = await stockReq.query('SELECT StockID, Quantity, Price, UnitID FROM Pharmacy_Stocks WHERE MedicineID = @mid AND LotNumber = @lot');
                        const stock = stockRes.recordset[0];

                        if (!stock || stock.Quantity < alloc.quantity) {
                            throw new Error(`Insufficient stock for lot ${alloc.lotNumber}`);
                        }

                        const updateReq = new sql.Request(transaction);
                        updateReq.input('sid', sql.Int, stock.StockID);
                        updateReq.input('deduct', sql.Int, alloc.quantity);
                        await updateReq.query('UPDATE Pharmacy_Stocks SET Quantity = Quantity - @deduct WHERE StockID = @sid');

                        const detailReq = new sql.Request(transaction);
                        detailReq.input('saleId', sql.Int, saleId);
                        detailReq.input('mid', sql.Int, medId);
                        detailReq.input('qty', sql.Int, alloc.quantity);
                        detailReq.input('price', sql.Decimal(18, 2), stock.Price || 0);
                        detailReq.input('unitId', sql.Int, stock.UnitID || null);
                        await detailReq.query('INSERT INTO Pharmacy_Sales_Details (SaleID, MedicineID, Quantity, Price, UnitID) VALUES (@saleId, @mid, @qty, @price, @unitId)');
                    }
                } else {
                    // Fallback FIFO (if no allocations provided)
                    const stockReq = new sql.Request(transaction);
                    stockReq.input('mid', sql.Int, medId);
                    const stocks = await stockReq.query('SELECT StockID, Quantity, Price, UnitID FROM Pharmacy_Stocks WHERE MedicineID = @mid AND Quantity > 0 ORDER BY ExpiryDate ASC');
                    
                    for (const stock of stocks.recordset) {
                        if (remainingToDeduct <= 0) break;
                        const deduct = Math.min(remainingToDeduct, stock.Quantity);
                        const updateReq = new sql.Request(transaction);
                        updateReq.input('sid', sql.Int, stock.StockID);
                        updateReq.input('deduct', sql.Int, deduct);
                        await updateReq.query('UPDATE Pharmacy_Stocks SET Quantity = Quantity - @deduct WHERE StockID = @sid');
                        
                        const detailReq = new sql.Request(transaction);
                        detailReq.input('saleId', sql.Int, saleId);
                        detailReq.input('mid', sql.Int, medId);
                        detailReq.input('qty', sql.Int, deduct);
                        detailReq.input('price', sql.Decimal(18, 2), stock.Price || 0);
                        detailReq.input('unitId', sql.Int, stock.UnitID || null);
                        await detailReq.query('INSERT INTO Pharmacy_Sales_Details (SaleID, MedicineID, Quantity, Price, UnitID) VALUES (@saleId, @mid, @qty, @price, @unitId)');

                        remainingToDeduct -= deduct;
                    }

                    if (remainingToDeduct > 0) {
                        throw new Error(`Insufficient stock for medicine ID ${medId}`);
                    }
                }
            }

            await transaction.commit();
            res.json({ success: true, saleId });
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: err.message || 'Database error' });
    }
});

app.get('/api/pharmacy/inventory-full', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT 
                ps.StockID as id, 
                m.ProductName as productName, 
                m.GenericName as genericName, 
                ps.LotNumber as batchNumber, 
                ps.ExpiryDate as expiryDate, 
                ps.Quantity as quantity, 
                mu.UnitName as unit,
                ps.DateReceived as dateReceived,
                'N/A' as supplier
            FROM Pharmacy_Stocks ps
            JOIN Medicines m ON ps.MedicineID = m.MedicineID
            JOIN Medicine_Unit mu ON ps.UnitID = mu.UnitID
            LEFT JOIN Medicine_Category mc ON m.CategoryID = mc.CategoryID
            ORDER BY m.ProductName
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/pharmacy/sales-history', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT 
                ps.SaleID,
                ps.SaleDate,
                p.FullName as PatientName,
                ISNULL((SELECT SUM(Quantity * Price) FROM Pharmacy_Sales_Details WHERE SaleID = ps.SaleID), 0) as TotalValue,
                ISNULL((SELECT SUM(Quantity) FROM Pharmacy_Sales_Details WHERE SaleID = ps.SaleID), 0) as TotalItems
            FROM Pharmacy_Sales ps
            LEFT JOIN Patients p ON ps.PatientID = p.PatientID
            ORDER BY ps.SaleDate DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

app.get('/api/pharmacy/reports/inventory-log', async (req, res) => {
    const { month, year } = req.query;
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('month', sql.Int, parseInt(month));
        request.input('year', sql.Int, parseInt(year));
        
        const result = await request.query(`
            SELECT 
                mu.UnitName as measure,
                m.ProductName as description,
                ISNULL((SELECT SUM(Quantity) FROM Pharmacy_Stocks WHERE MedicineID = m.MedicineID AND MONTH(DateReceived) = @month AND YEAR(DateReceived) = @year), 0) as received,
                ISNULL((SELECT SUM(Quantity) FROM Pharmacy_Stocks WHERE MedicineID = m.MedicineID), 0) as inventory,
                ISNULL((SELECT SUM(psd.Quantity) FROM Pharmacy_Sales_Details psd JOIN Pharmacy_Sales ps ON psd.SaleID = ps.SaleID WHERE psd.MedicineID = m.MedicineID AND MONTH(ps.SaleDate) = @month AND YEAR(ps.SaleDate) = @year), 0) as issued,
                ISNULL((SELECT TOP 1 Price FROM Pharmacy_Stocks WHERE MedicineID = m.MedicineID ORDER BY DateReceived DESC), 0) as price
            FROM Medicines m
            JOIN Medicine_Unit mu ON m.UnitID = mu.UnitID
            WHERE m.IsActive = 1
              AND (
                  EXISTS(SELECT 1 FROM Pharmacy_Stocks WHERE MedicineID = m.MedicineID) OR
                  EXISTS(SELECT 1 FROM Pharmacy_Sales_Details psd JOIN Pharmacy_Sales ps ON psd.SaleID = ps.SaleID WHERE psd.MedicineID = m.MedicineID AND MONTH(ps.SaleDate) = @month AND YEAR(ps.SaleDate) = @year)
              )
            ORDER BY m.ProductName
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ ERROR:', err);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => { console.log(`🚀 Server running at http://localhost:${PORT}`); });
