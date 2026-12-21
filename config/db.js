
const sql = require('mssql/msnodesqlv8');
const config = {
    server: 'localhost',
    database: 'QL_TRUNG_TAM_ANH_NGU_ANI',

    driver: 'ODBC Driver 18 for SQL Server',

    options: {
        trustedConnection: true,
        trustServerCertificate: true
    }
};

const connectDB = async () => {
    try {
        await sql.connect(config);
        console.log('Kết nối SQL Server thành công!');
    } catch (err) {
        console.error('Lỗi kết nối SQL Server:', err.message);
    }
};

module.exports = { sql, connectDB };



