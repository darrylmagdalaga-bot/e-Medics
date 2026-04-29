const sql = require('mssql');
require('dotenv').config();
const config = {
    user: 'admincicto',
    password: '1Kutob10',
    server: 'alterdb.database.windows.net',
    database: 'DBTesting',
    port: 1433,
    options: { encrypt: true, trustServerCertificate: false }
};
async function listTables() {
    try {
        await sql.connect(config);
        const result = await sql.query('SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = \'BASE TABLE\'');
        console.log(JSON.stringify(result.recordset, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
listTables();
