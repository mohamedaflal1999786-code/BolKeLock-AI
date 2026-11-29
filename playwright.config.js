import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',timeout:30000,fullyParallel:false,reporter:'list',
 use:{baseURL:'http://127.0.0.1:3000',browserName:'chromium',headless:true,launchOptions:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}},
 webServer:{command:'node server.mjs',url:'http://127.0.0.1:3000/healthz',reuseExistingServer:!process.env.CI,timeout:30000,env:{...process.env,PORT:'3000',DATA_DIR:'/tmp/bolkelock-playwright'}},
});
