const sql = require('mssql');
const db = require('./ms_db');
const logger = require('../../core/logger');

function getOrderData (track, language) {
    return new Promise(function (resolve, reject) {
        try {
            const sqlQuery = new sql.Request(db.pool);
            sqlQuery
                .input('OrderTrackNum', sql.NVarChar(20), track)
                .input('Language', sql.NVarChar(10), language)
                .execute('sp_mobile_sel_OrderForClient', (error, result) => {
                    if (error != null) {
                        reject(error);
                    } else {
                        resolve(result.recordsets[0]);
                    }
                });
        } catch (e) {
            logger.log.error('getOrderData: ' + e.message);
            logger.dev_log('getOrderData: ' + e.message);
            reject(e);
        }
    });
}

function getTSDData (track) {
    return new Promise(function (resolve, reject) {
        try {
            const sqlQuery = new sql.Request(db.pool);
            sqlQuery
                .input('OrderTrackNum', sql.NVarChar(20), track)
                .execute('sp_mobile_sel_TSDForClient', (error, result) => {
                    if (error != null) {
                        reject(error);
                    } else {
                        resolve(result.recordsets[0]);
                    }
                });
        } catch (e) {
            logger.log.error('getTSDData: ' + e.message);
            logger.dev_log('getTSDData: ' + e.message);
            reject(e);
        }
    });
}

exports.get_order_data = getOrderData;
exports.get_TSD_data = getTSDData;
