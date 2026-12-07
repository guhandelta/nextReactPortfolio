const fs = require('fs');
const path = require('path');

if(process.env.NODE_ENV === 'production'){
    module.exports = require('./prod.js');
}else if(fs.existsSync(path.join(__dirname, 'dev.js'))){
    module.exports = require('./dev.js');
}else{
    module.exports = {
        DB_URI: process.env.DB_URI || 'mongodb://127.0.0.1:27017/nextreactportfolio'
    };
}