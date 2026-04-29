const sql = require('mssql');
require('dotenv').config();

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

async function run() {
    try {
        await sql.connect(config);
        const result = await sql.query(`
            SELECT COLUMN_NAME, DATA_TYPE 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'Warehouse_Bulk_Release_Details'
        `);
        console.log(result.recordset);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
run();
