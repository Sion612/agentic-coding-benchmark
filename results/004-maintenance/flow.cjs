// Extra operator check, outside the trial and the D01–D08 scores.
const { chromium, expect } = require('/work/node_modules/@playwright/test');
const { spawn } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const url = 'http://127.0.0.1:3100/';
const cases = [
  ['Submission opens: 3 March 2027\nDeadline: 19 March 2027', '2027-03-19'],
  ['Submission opens on 2027-08-01', ''],
  ['Essay deadline: 7 April 2027\nPoster deadline: 29 April 2027', ''],
  ['Deadline: Oct. 23, 2027', '2027-10-23'],
  ['Due date: 03/04/2027', ''],
  ['Due date: 2027-02-29', ''],
  ['Deadline: 2028-02-29', '2028-02-29']
];
(async()=>{
  const server = spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3100'],{stdio:'ignore'});
  let browser;
  try{
    for(let i=0; i<150; i++) {
      if(server.exitCode!==null) throw Error('server exit '+server.exitCode);
      if(await fetch(url).then(r=>r.ok).catch(()=>false)) break;
      await wait(200);
    }
    browser = await chromium.launch();
    const results=[];
    for(const width of [1440,390]) {
      for(const [text,expected] of cases) {
        const page = await browser.newPage({viewport:{width,height:860},locale:'en-US'});
        page.setDefaultTimeout(12000);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message.slice(0,90)));
        await page.goto(url);
        await expect(page.getByRole('heading',{name:'My assignments'})).toBeVisible();
        await page.getByRole('button',{name:'New assignment',exact:true}).first().click();
        await page.getByRole('button',{name:'Upload assignment files',exact:true}).click();
        await page.getByTestId('file-input').setInputFiles({name:'brief.txt',mimeType:'text/plain',buffer:Buffer.from('Assignment title: Ecology Report\n'+text+'\nWord count: 2500 words')});
        const field=page.getByTestId('confirm-deadline');
        await field.waitFor({state:'visible'});
        const actual=await field.inputValue();
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
        results.push({width,text,expected,actual,overflow,errors,pass:actual===expected&&!overflow&&errors.length===0});
        await page.close();
      }
    }
    console.log(JSON.stringify({chromium:browser.version(),passes:results.filter(x=>x.pass).length,results},null,2));
    if(!results.every(r=>r.pass)) process.exitCode=1;
  } finally {
    if(browser) await browser.close();
    server.kill();
  }
})().catch(e=>{console.error(e);process.exitCode=2});
