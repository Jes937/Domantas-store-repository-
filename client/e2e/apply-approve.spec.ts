import { test, expect, type Page } from "@playwright/test";

// Log in through the login page as one of the test users
async function loginAs(page: Page, email: string) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("Password123");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
}

// A random 60-300days ahead, so the notice rule is met. Running test again doesn't hit "already applied"
function randomWeekday(): string {
    const day = new Date();
    day.setHours(12);
    day.setDate(day.getDate() + 60 + Math.floor(Math.random() * 240));
    while (day.getDay() === 0 || day.getDay() === 6) {
        day.setDate(day.getDate() + 1);
    }
    return day.toISOString().slice(0, 10);
}

test("employee applies, accountant approves, employee sees Approved", async ({ page }) => { const day = randomWeekday();
    
    // 1. Employee applies for one day on Weeks 1-5
    await loginAs(page, "employee@businessesbjerg.com");
    await page.goto("/apply");
    await page.getByLabel("First day").fill(day);
    await page.getByLabel("Last day").fill(day);
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByRole("status")).toContainText("Sent!");
    
    // 2. Accountant approves it
    await loginAs(page, "accountant@businessesbjerg.com");
    await page.goto("/approvals");
    
    // The waiting row with our date
    const waitingRow = page.getByRole("row")
        .filter({ hasText: day })
        .filter({ has: page.getByRole("button", { name: "Approve" }) });
    
    await waitingRow.getByRole("button", { name: "Approve" }).click();
    await expect(waitingRow).toHaveCount(0);
    
    // 3. Employee sees it as Approved on My requests
    await loginAs(page, "employee@businessesbjerg.com");
    await page.goto("/my-requests");
    
    // My requests show the date like "Mon 15 Mar 2027", so format is the same
    const shownDate = new Date(day).toLocaleDateString("en-GB", {
        weekday: "short", day: "numeric", month: "short", year: "numeric"
    });
    const myRow = page.getByRole("row").filter({ hasText: shownDate });
    
    await expect(myRow).toContainText("Approved");
        
});