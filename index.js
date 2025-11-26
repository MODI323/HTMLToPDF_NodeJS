const express = require('express');
const bodyParser = require('body-parser');
const { Request, Response } = require('express');
const puppeteer = require('puppeteer-core'); // changed here to puppeteer-core
const path = require('path');
const cors = require('cors'); 

//By - Start
//const axios = require('axios'); //const cheerio = require('cheerio');
const puppetreer = require('puppeteer');
const { convert } = require('html-to-text');
//By - End

const app = express();
const PORT = process.env.PORT || 3000;

// Update: System Chrome path on Windows (adjust this if your Chrome.exe path is different)
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
//const pathToChrome1 = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const pathToChrome = 'C:\\inetpub\\wwwroot\\pdf.dialerp.com\\chrome\\win64-139.0.7258.154\\chrome-win64\\chrome.exe';

app.use(cors(),express.urlencoded({ limit: '50mb',extended: true }),
express.json({limit: '50mb'}),
bodyParser.json({ limit: '50mb' }));

const htmltopdf = async (req, res) => {
  let browser; // declare outside so it's accessible in finally
  try {
    let { html, filename, format } = req.body;
    if (!html) {
      return res.status(400).send('HTML content is required.');
    }
    if (!filename) {
      return res.status(400).send('Filename is required.');
    }
    if (!format) {
      format = 'A4';
    }

    browser = await puppeteer.launch({
      executablePath: EDGE_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdf = await page.pdf({
      format: format,
      printBackground: true,
      displayHeaderFooter: true,
      footerTemplate: `
        <div style="font-size:10px; width:100%; text-align:center; margin-top:10px;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      `,
      headerTemplate: `<div></div>`,
      margin: {
        top: '40px',
        bottom: '60px',
        left: '20px',
        right: '20px',
      },
      timeout: 0
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}.pdf"`,
      'Content-Length': pdf.length
    }).send(pdf);

  } catch (e) {
    console.error('Error generating PDF:', e);
    res.status(500).send('PDF generation failed: ' + e);
  } finally {
    // ✅ cleanup
    if (browser) {
      await browser.close();
    }
  }
};

//Below Function Read the URL and Convert into HTML and also Convert into text and return text
const readURLtoText = async (req, res) => {
  const { url } = req.body;
  //const { url } = req.query; // Using Query Parameter in URL
  if (!url) {
    return res.status(400).send('URL parameter is required.');
  }
  if(!isValidHttpUrl(url)){
    return res.status(400).send('Invalid URL.');
  }
  let browser;
  try {
    //browser = await puppetreer.launch();
     browser = await puppeteer.launch({
      executablePath: EDGE_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2'}); // This waits for a period of no network activity.
    const html = await page.content();
    const text = convert(html, {wordwrap:130});
    res.status(200).send(text);
  } catch (error) {
    console.error('URL Scraping failed:', error);
    res.status(500).send('An error occurred '+ error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

const readURLtoHtml = async (req, res) => {
  const { url } = req.body;
  //const { url } = req.query; // Using Query Parameter in URL
  if (!url) {
    return res.status(400).send('URL parameter is required.');
  }
  if(!isValidHttpUrl(url)){
    return res.status(400).send('Invalid URL.');
  }
  let browser;
  try {
    //browser = await puppetreer.launch();
      
      browser = await puppetreer.launch({
      executablePath: pathToChrome,
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2'}); // This waits for a period of no network activity.
    const html = await page.content();
    res.status(200).send(html);
  } catch (error) {
    console.error('URL Scraping failed:', error);
    res.status(500).send('An error occurred '+ error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

function isValidHttpUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (_) {
    return false;
  }
}

const readURLtoText2 = async (req, res) => {
  const { url } = req.body;
  //const { url } = req.query; // Using Query Parameter in URL
  if (!url) {
    return res.status(400).send('URL parameter is required.');
  }
  if (!isValidHttpUrl(url)) {
    return res.status(400).send('Invalid URL.');
  }
  let browser;
  try {
    //browser = await puppetreer.launch();
     browser = await puppeteer.launch({
      executablePath: EDGE_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2' }); // This waits for a period of no network activity.
    //const html = await page.content();
    await page.evaluate(() => {
      const selectorsToRemove = [ "script","style", "img","svg","i","mat-icon","link","noscript"];
      selectorsToRemove.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => el.remove());
      });
    });
    let text = await page.evaluate(() => document.body.innerText);
    text = text.replace(/\b(task_alt|home|menu|close|search|star|favorite)\b/gi, "");
    res.status(200).send(text);
  } catch (error) {
    console.error('URL Scraping failed:', error);
    res.status(500).send('An error occurred ' + error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};




app.post('/api/urltohtml', readURLtoHtml);
app.post('/api/urltotext', readURLtoText2);
app.post('/htmltopdf', htmltopdf);

app.get('/', (req, res) => {
  res.send('Hello from Node.js on IIS!');
});

app.listen(PORT, () => {
  console.log(`Server running at port ${PORT}`);
});
