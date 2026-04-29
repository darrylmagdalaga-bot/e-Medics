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

async function testDR() {
    try {
        await sql.connect(config);
        
        console.log('Testing DR_Header insert...');
        const hReq = new sql.Request();
        hReq.input('num', sql.NVarChar, 'TEST-DR');
        hReq.input('date', sql.Date, '2026-01-01');
        const hRes = await hReq.query('INSERT INTO DR_Header (DR_Number, DR_Date, SupplierName, ReceivedBy, Remarks) OUTPUT INSERTED.DR_ID VALUES (@num, @date, \'TEST\', \'TEST\', \'TEST\')');
        const drId = hRes.recordset[0].DR_ID;
        console.log('DR_Header insert successful! ID:', drId);
        
        console.log('Testing DR_Items insert...');
        const iReq = new sql.Request();
        iReq.input('drId', sql.Int, drId);
        iReq.input('mid', sql.Int, 1);
        iReq.input('qty', sql.Int, 5);
        await iReq.query('INSERT INTO DR_Items (DR_ID, MedicineID, QuantityReceived, LotNumber, ExpiryDate) VALUES (@drId, @mid, @qty, \'TEST\', \'2026-12-31\')');
        console.log('DR_Items insert successful!');
        
        console.log('Cleaning up...');
        await sql.query('DELETE FROM DR_Items WHERE DR_ID = ' + drId);
        await sql.query('DELETE FROM DR_Header WHERE DR_ID = ' + drId);
        console.log('Cleanup successful!');
        
        process.exit(0);
    } catch (err) {
        console.error('ERROR DETECTED:');
        console.error(err);
        process.exit(1);
    }
}
testDR();
