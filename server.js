const express = require('express');
const next = require('next');
// UPGRADE (Next.js 7 -> 16): Removed `next-routes` (`./routes`); Next.js handles dynamic routes natively.

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
// UPGRADE (Next.js 7 -> 16): Use Next.js built-in `app.getRequestHandler()` instead of `routes.getRequestHandler(app)`.
const handle = app.getRequestHandler();

app.prepare()
.then(() => {
    const server = express();
    
    // This block handles specific requests, and is placed before server.get('*',(req,res) =>{-
    // -as the control never crosses that block, to enter this block, and this block never gets executed
    // * is the wild card here
    // server.get('/portfolio/:id', (req, res) => { 
    //     const actualPage = '/portfolio'
    //     const queryParams = { id: req.params.id }
    //     app.render(req, res, actualPage, queryParams)
    // }) ==> This block is not required anymore as this functionality is taken care by next/routes

    

    // UPGRADE (Next.js 7 -> 16): Forward all HTTP methods to Next.js and remove redundant `server.use(handle)` on `.listen()`.
    server.all('*', (req, res) => {
        return handle(req, res);
    });

    server.listen(4000, (err) => {
        if (err) throw err
        console.log('> Ready on http://localhost:4000')
    });
})
.catch((ex) => {
    console.error(ex.stack)
    process.exit(1)
})
    