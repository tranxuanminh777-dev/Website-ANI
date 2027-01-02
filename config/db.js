const sql = require('mssql/msnodesqlv8');
const config = {
    server: 'localhost',
    database: 'QL_TRUNG_TAM_ANH_NGU_ANI_V2',

    driver: 'ODBC Driver 18 for SQL Server',

    options: {
        trustedConnection: true,
        trustServerCertificate: true
    }
};

const connectDB = async () => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT DB_NAME() AS CSDL');
        if (result.recordset[0]?.CSDL !== config.database) {
            throw new Error('Sai cơ sở dữ liệu ANI V2.');
        }
        console.log('Đã kết nối SQL Server:', config.database);
        return pool;
    } catch (err) {
        await sql.close().catch(() => {});
        throw err;
    }
};

module.exports = { sql, connectDB };
