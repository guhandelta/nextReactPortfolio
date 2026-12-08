// UPGRADE (Next.js 7 -> 16): Added production DB_URI fallback so `NODE_ENV=production node server/index.js`
// does not crash synchronously with `MongooseError: The uri parameter must be a string, got "undefined"`.
module.exports = {
    DB_URI: process.env.DB_URI || 'mongodb://127.0.0.1:27017/nextreactportfolio'
};
