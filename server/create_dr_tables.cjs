const sql = require("mssql");
const config = {
    user: "admincicto",
    password: "1Kutob10",
    server: "alterdb.database.windows.net",
    database: "DBTesting",
    port: 1433,
    options: { encrypt: true, trustServerCertificate: false }
};

const query = `
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='DR_Header' AND xtype='U')
BEGIN
    CREATE TABLE DR_Header (
        DR_ID INT IDENTITY(1,1) PRIMARY KEY,
        DR_Number NVARCHAR(50) NOT NULL,
        DR_Date DATE NOT NULL,
        SupplierName NVARCHAR(150),
        ReceivedBy NVARCHAR(100),
        Remarks NVARCHAR(MAX),
        DateEncoded DATETIME DEFAULT GETDATE()
    );
END

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='DR_Items' AND xtype='U')
BEGIN
    CREATE TABLE DR_Items (
        DR_Item_ID INT IDENTITY(1,1) PRIMARY KEY,
        DR_ID INT NOT NULL,
        MedicineID INT NOT NULL,
        QuantityReceived INT NOT NULL,
        LotNumber NVARCHAR(100),
        ExpiryDate DATE,

        CONSTRAINT FK_DR_Items_Header 
            FOREIGN KEY (DR_ID) REFERENCES DR_Header(DR_ID)
            ON DELETE CASCADE,

        CONSTRAINT FK_DR_Items_Medicine 
            FOREIGN KEY (MedicineID) REFERENCES Medicines(MedicineID)
    );

    ALTER TABLE DR_Items
    ADD CONSTRAINT CHK_QuantityReceived_Positive
    CHECK (QuantityReceived > 0);

    CREATE INDEX IDX_DR_Items_DR_ID ON DR_Items(DR_ID);
    CREATE INDEX IDX_DR_Items_MedicineID ON DR_Items(MedicineID);
END
`;

(async () => {
    try {
        console.log("Connecting to Azure SQL...");
        await sql.connect(config);
        console.log("Connected. Executing query...");
        await sql.query(query);
        console.log("Tables DR_Header and DR_Items created successfully!");
        process.exit(0);
    } catch (e) {
        console.error("ERROR:", e.message);
        process.exit(1);
    }
})();
