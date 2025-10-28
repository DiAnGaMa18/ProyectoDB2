const express = require('express');
const cors = require('cors');
const { getConnection, sql } = require('./config/database');
require('dotenv').config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ruta de prueba de conexión
app.get('/api/test-connection', async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request().query('SELECT @@VERSION as version, DB_NAME() as database_name');
        res.json({ 
            success: true, 
            message: 'Conexión exitosa a SQL Server',
            database: result.recordset[0].database_name,
            version: result.recordset[0].version
        });
    } catch (err) {
        res.status(500).json({ 
            success: false, 
            error: err.message 
        });
    }
});
 
// Obtener todas las tablas
app.get('/api/tables', async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request().query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME
        `);
        res.json({
            success: true,
            tables: result.recordset
        });
    } catch (err) {
        res.status(500).json({ 
            success: false,
            error: err.message 
        });
    }
});

// Obtener datos de una tabla
app.get('/api/data/:tableName', async (req, res) => {
    try {
        const { tableName } = req.params;
        const limit = req.query.limit || 100;
        const pool = await getConnection();
        const result = await pool.request()
            .query(`SELECT TOP ${limit} * FROM ${tableName}`);
        res.json({
            success: true,
            table: tableName,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        res.status(500).json({ 
            success: false,
            error: err.message 
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📊 Base de datos: FerreteriaCentral`);
    console.log(`🔗 Prueba: http://localhost:${PORT}/api/test-connection`);
});

process.on('SIGINT', async () => {
    const { closeConnection } = require('./config/database');
    await closeConnection();
    process.exit(0);
});