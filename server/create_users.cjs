const sql = require('mssql');
const config = {
    user: 'admincicto',
    password: '1Kutob10',
    server: 'alterdb.database.windows.net',
    database: 'DBTesting',
    port: 1433,
    options: { encrypt: true, trustServerCertificate: false }
};

const createQuery = 'CREATE TABLE Users (UserID INT IDENTITY(1,1) PRIMARY KEY, Username NVARCHAR(50) NOT NULL UNIQUE, Password NVARCHAR(255) NOT NULL, FullName NVARCHAR(100), Role NVARCHAR(20) NOT NULL CHECK (Role IN (\'Admin\', \'Inventory Staff\', \'Warehouse Staff\')), IsActive BIT DEFAULT 1, DateCreated DATETIME DEFAULT GETDATE(), LastLogin DATETIME NULL)';

async function createTable() {
    try {
        await sql.connect(config);
        await sql.query(createQuery);
        console.log('✅ Users table created successfully!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error creating table:', err.message);
        process.exit(1);
    }
}
createTable();
