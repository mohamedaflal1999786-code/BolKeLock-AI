import {test,expect} from '@playwright/test';

test('independent customer and mechanic complete voice-agreement mirror',async({browser})=>{
 const customerContext=await browser.newContext({viewport:{width:390,height:844}});
 const mechanicContext=await browser.newContext({viewport:{width:390,height:844}});
 const customer=await customerContext.newPage(),mechanic=await mechanicContext.newPage();
 await customer.goto('/');await customer.getByRole('button',{name:/start speaking/i}).click();
 await customer.locator('#raw').fill('Bike service 2500 rupees, naalaikku delivery');
 await customer.getByRole('button',{name:/analyze agreement/i}).click();
 await customer.locator('#service').fill('Motorcycle repair');await customer.locator('#price').fill('2500');await customer.locator('#date').fill('2026-11-30');
 await customer.getByRole('button',{name:/confirm terms/i}).click();
 await customer.getByRole('button',{name:/create secure invitation/i}).click();
 await expect(customer.locator('#inviteQR')).toHaveAttribute('src',/^data:image\/png;base64,/);
 const link=await customer.locator('#invite').inputValue();
 await mechanic.goto(link);await expect(mechanic.getByText(/mechanic · private invitation/i)).toBeVisible();
 await mechanic.locator('#reply').fill('Yes, I will ask first before changing parts.');
 await mechanic.locator('#term').fill('No extra parts or labor without customer approval.');
 await mechanic.getByRole('button',{name:/review final agreement/i}).click();
 await expect(mechanic.getByText(/live approval/i)).toBeVisible();
 await mechanic.getByRole('button',{name:/confirm as mechanic/i}).click();
 await expect(customer.getByRole('button',{name:/confirm as customer/i})).toBeEnabled();
 await customer.getByRole('button',{name:/confirm as customer/i}).click();
 await expect(customer.getByText(/trust receipt/i)).toBeVisible({timeout:10000});
 await expect(mechanic.getByText(/trust receipt/i)).toBeVisible({timeout:10000});
 await expect(customer.getByText(/server content hash/i)).toBeVisible();
 await expect(customer.getByRole('button',{name:/download bilingual pdf/i})).toBeVisible();
 await expect(customer.getByRole('button',{name:/verify receipt/i})).toBeVisible();
 await customerContext.close();await mechanicContext.close();
});
