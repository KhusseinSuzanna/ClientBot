const Bot = require('node-telegram-bot-api');

const logger = require('../../core/logger');
const config = require('config');
const botModel = require('../model/sql_proc');

class TelegramBot {
    constructor () {
        this.translate = {
            'ru.cust': 'Ведущий не найден',
            'ru.track': 'Введите трек номер',
            'ru.tracknum': 'Трек-номер неверный!',

            'en.cust': 'Customer not found',
            'en.track': 'Enter your track number',
            'en.tracknum': 'Track number is invalid!'
        };
        this.language = 'en';
        this.default_language = 'en';
        this.token = config.get('bot_key');
        this.bot = null;
        this.users = {};
        this.arm_users = [];
        this.is_user_loaded = false;
    }

    _translate (key) {
        if (this.translate[`${this.language}.${key}`] === undefined) {
            return this.translate[`${this.default_language}.${key}`];
        } else {
            return this.translate[`${this.language}.${key}`];
        }
    }

    get bot () {
        return this._bot;
    }

    set bot (value) {
        this._bot = value;
    }

    _parseTrackNumber (userId, trackNumber, curMes) {
        const self = this;
        if (this._isTrackNumValid(trackNumber)) {
            self._sendButtons(userId);
            this.users[curMes.from.id] = this._fillUser(curMes.from.id, trackNumber);
        } else {
            self.bot.sendMessage(userId, self._translate('tracknum'));
            self.bot.sendMessage(userId, self._translate('track'));
        }
    }

    _getInfoByButton (userId, trackNumber, action) {
        const self = this;
        const options = {
            parse_mode: 'markdown',
            disable_web_page_preview: false
        };
        if (action === 'location') {
            botModel.get_order_data(trackNumber, this.language)
                .then(async function (resp) {
                    let answer = self._translate('cust');
                    for (let i = 0; i < resp.length; i++) {
                        answer = resp[i].Message;
                        await self.bot.sendMessage(userId, answer, options);
                    }
                    self.bot.sendMessage(userId, self._translate('track'));
                })
                .catch(function (err) {
                    self.bot.sendMessage(userId, self._translate('track'));
                    logger.log.error(err.message);
                });
        } else if (action === 'docStatus') {
            botModel.get_TSD_data(trackNumber)
                .then(async function (resp) {
                    let answer = self._translate('cust');
                    for (let i = 0; i < resp.length; i++) {
                        answer = resp[i].Message;
                        await self.bot.sendMessage(userId, answer, options);
                    }
                    self.bot.sendMessage(userId, self._translate('track'));
                })
                .catch(function (err) {
                    self.bot.sendMessage(userId, self._translate('track'));
                    logger.log.error(err.message);
                });
        }
    }

    _fillUser (TelegramId, TrackNumber) {
        return {
            TelegramId: TelegramId,
            TrackNumber: TrackNumber,
            action: ''
        };
    }

    _isTrackNumValid (trackNumber) {
        if (trackNumber.length !== 12) {
            return false;
        } else {
            const mask = /[A-Za-z][A-Za-z]\d\d\d\d\d\d\d\d[A-Za-z][A-Za-z]/;
            return trackNumber.search(mask) !== -1;
        }
    }

    _sendButtons (userId) {
        const options = {
            reply_markup: JSON.stringify({
                inline_keyboard: [
                    [{ text: 'Местоположение груза', callback_data: 'location' }],
                    [{ text: 'Статус по документам', callback_data: 'docStatus' }]
                ]
            })
        };
        this.bot.sendMessage(userId, 'Выберите действие:', options);
    }

    _init () {
        const self = this;
        this.bot = new Bot(this.token, {
            polling: {
                interval: 300,
                autoStart: true,
                params: {
                    timeout: 10
                }
            }
        });

        this.bot.on('message', (msg) => {
            self.language = msg.from.language_code;
            logger.dev_log(self.language);
            self._parseTrackNumber(msg.chat.id, msg.text, msg);
        });

        this.bot.on('callback_query', function (msg) {
            if (self.users[msg.from.id] !== undefined) {
                self.users[msg.from.id].action = msg.data;
                self._getInfoByButton(msg.from.id, self.users[msg.from.id].TrackNumber, self.users[msg.from.id].action);
                self.users[msg.from.id].action = '';
                self.users[msg.from.id].TelegramId = '';
                self.users[msg.from.id].TrackNumber = '';
            }
        });
    }
}

const telegramBot = new TelegramBot();
telegramBot._init();

module.exports = telegramBot;
