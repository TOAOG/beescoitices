"""Regression checks: python3 tests/mobile-house.py (running preview required)."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

OUT = Path('/tmp/browser/mobile-hybrid')
OUT.mkdir(parents=True, exist_ok=True)

async def offset(page):
    return await page.locator('.house-stage').evaluate(
        "el => parseFloat(el.style.getPropertyValue('--house-look-x')) || 0")

async def test_lateral_exploration(page):
    left = page.get_by_role('button', name='Olhar para a esquerda', exact=True)
    right = page.get_by_role('button', name='Olhar para a direita', exact=True)
    start_y = await page.evaluate('window.scrollY')
    await left.click()
    await page.wait_for_function("parseFloat(document.querySelector('.house-stage').style.getPropertyValue('--house-look-x')) > 20")
    await expect(left).to_be_disabled()
    await page.screenshot(path=str(OUT / 'left.png'))
    await right.click()
    await page.wait_for_timeout(800)
    assert abs(await offset(page)) < 5, 'Center must restore the artwork position'
    await right.click()
    await page.wait_for_function("parseFloat(document.querySelector('.house-stage').style.getPropertyValue('--house-look-x')) < -20")
    await expect(right).to_be_disabled()
    assert abs(await page.evaluate('window.scrollY') - start_y) < 2, 'Looking must not scroll to another room'
    await page.screenshot(path=str(OUT / 'right.png'))
    await left.click()
    await page.wait_for_timeout(800)
    print('PASS lateral looking: left, center, right; scroll position retained')

async def test_walk_and_scroll(page):
    await page.get_by_role('button', name='Entrar pela porta — Cozinha', exact=True).click()
    await page.wait_for_function('window.scrollY > 1200', timeout=15000)
    await page.wait_for_timeout(2500)
    left = page.get_by_role('button', name='Olhar para a esquerda', exact=True)
    await expect(left).to_be_enabled(timeout=15000)
    kitchen_y = await page.evaluate('window.scrollY')
    assert kitchen_y > 1000, 'Walking through the door must advance the shared scroll camera'
    await left.click()
    await page.wait_for_timeout(800)
    assert await offset(page) > 100, 'Kitchen must remain laterally explorable after walking'
    await page.screenshot(path=str(OUT / 'kitchen.png'))
    await page.mouse.wheel(0, 1280)
    await page.wait_for_timeout(3000)
    assert await page.evaluate('window.scrollY') > kitchen_y + 1000, 'Scrolling must continue the same tour'
    assert abs(await offset(page)) < 5, 'Arriving in the next room must center the camera'
    assert await page.locator('.house-stage').count() == 1, 'Only one house stage may exist'
    await expect(left).to_be_enabled()
    await left.click()
    await page.wait_for_timeout(800)
    assert await offset(page) > 100, 'Lateral controls must still work after scrolling'
    await page.screenshot(path=str(OUT / 'after-scroll.png'))
    assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'No horizontal document overflow'
    print('PASS hybrid camera: walking, scrolling, and looking share one stage')

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 392, 'height': 852}, is_mobile=True, has_touch=True)
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        await page.goto('http://localhost:8080', wait_until='load')
        await expect(page.locator('.intro-root')).to_have_count(0, timeout=30000)
        await expect(page.get_by_role('button', name='Olhar para a esquerda', exact=True)).to_be_enabled(timeout=30000)
        await test_lateral_exploration(page)
        await test_walk_and_scroll(page)
        assert not errors, errors
        print('PASS no runtime errors')
        await context.close()
        landscape = await browser.new_context(viewport={'width': 852, 'height': 392}, is_mobile=True, has_touch=True)
        page = await landscape.new_page()
        await page.goto('http://localhost:8080', wait_until='load')
        await expect(page.locator('.intro-root')).to_have_count(0, timeout=30000)
        await test_lateral_exploration(page)
        await page.screenshot(path=str(OUT / 'landscape.png'))
        await landscape.close()
        desktop = await browser.new_context()
        page = await desktop.new_page()
        await page.goto('http://localhost:8080', wait_until='load')
        await expect(page.locator('.intro-root')).to_have_count(0, timeout=30000)
        await expect(page.locator('.house-stage--mobile')).to_have_count(0)
        await page.mouse.wheel(0, 2700)
        await page.wait_for_timeout(3000)
        assert await page.evaluate('window.scrollY') > 2500, 'Desktop scroll camera must remain functional'
        assert await offset(page) == 0, 'Mobile looking must not alter the desktop camera'
        await page.screenshot(path=str(OUT / 'desktop.png'))
        print('PASS landscape and desktop scroll camera')
        await browser.close()

asyncio.run(main())