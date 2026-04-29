const sql = require('mssql');
require('dotenv').config();

const config = {
    user: process.env.DB_USER || 'admincicto',
    password: process.env.DB_PASSWORD || '1Kutob10',
    server: process.env.DB_SERVER || 'alterdb.database.windows.net',
    database: process.env.DB_NAME || 'DBTesting',
    port: 1433,
    options: { encrypt: true, trustServerCertificate: false }
};

async function testInsert() {
    try {
        await sql.connect(config);
        const request = new sql.Request();
        request.input('mid', sql.Int, 1);
        request.input('uid', sql.Int, 1);
        request.input('qty', sql.Int, 10);
        request.input('ln', sql.NVarChar, 'TEST');
        request.input('exp', sql.Date, '2026-12-31');
        
        console.log('Attempting insert into Warehouse_Stocks...');
        await request.query('INSERT INTO Warehouse_Stocks (MedicineID, UnitID, Quantity, LotNumber, ExpiryDate) VALUES (@mid, @uid, @qty, @ln, @exp)');
        console.log('Insert successful!');
        
        console.log('Attempting cleanup...');
        await request.query('DELETE FROM Warehouse_Stocks WHERE LotNumber = \'TEST\'');
        console.log('Cleanup successful!');
        
        process.exit(0);
    } catch (err) {
        console.error('ERROR DETECTED:');
        console.error(err);
        process.exit(1);
    }
}
testInsert();
