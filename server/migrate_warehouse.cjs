const sql = require('mssql');
const config = { user: 'admincicto', password: '1Kutob10', server: 'alterdb.database.windows.net', database: 'DBTesting', port: 1433, options: { encrypt: true, trustServerCertificate: false } };
const migrationQueries = [
    'IF NOT EXISTS (SELECT * FROM sysobjects WHERE name=\'Warehouse_Receiving\' AND xtype=\'U\') CREATE TABLE Warehouse_Receiving (ReceivingID INT IDENTITY(1,1) PRIMARY KEY, DRNumber NVARCHAR(100) NOT NULL, SupplierName NVARCHAR(200), DeliveredTo NVARCHAR(200), Address NVARCHAR(500), DateDelivered DATE, Remarks NVARCHAR(MAX), EncodedBy INT REFERENCES Users(UserID), DateCreated DATETIME DEFAULT GETDATE())',
    'IF NOT EXISTS (SELECT * FROM sysobjects WHERE name=\'Warehouse_Receiving_Details\' AND xtype=\'U\') CREATE TABLE Warehouse_Receiving_Details (DetailID INT IDENTITY(1,1) PRIMARY KEY, ReceivingID INT REFERENCES Warehouse_Receiving(ReceivingID), ProductName NVARCHAR(200), Quantity INT, Unit NVARCHAR(50), LotNumber NVARCHAR(100), ExpiryDate DATE)'
];
(async () => {
    try {
        await sql.connect(config);
        console.log('Connected!');
        for (const query of migrationQueries) { await sql.query(query); console.log('OK'); }
        process.exit(0);
    } catch (err) { console.error(err.message); process.exit(1); }
})();
