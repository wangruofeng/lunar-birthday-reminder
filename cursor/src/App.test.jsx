import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';

// Assertions concern application state, not Framer Motion exit timing.
vi.mock('framer-motion', async () => {
  const React = await import('react');
  const components = new Map();
  return {
    AnimatePresence: ({ children }) => children,
    motion: new Proxy({}, {
      get(_, tag) {
        if (!components.has(tag)) components.set(tag, React.forwardRef(({
          initial, animate, exit, transition, layout, whileHover, whileTap, ...props
        }, ref) => React.createElement(tag, { ...props, ref })));
        return components.get(tag);
      },
    }),
  };
});

const key = 'birthday-reminder:list';
const sample = { id: 'fixture', name: '虚构样例', relation: '测试', lunarYear: null, lunarMonth: 12, lunarDay: 1 };
const seed = (items = [sample]) => localStorage.setItem(key, JSON.stringify(items));
const setTime = (date) => vi.setSystemTime(date);
const panel = () => document.querySelector('.reminder-card');
const list = () => document.querySelector('.list-card');
const reminders = () => panel().querySelectorAll('.reminder-item');
const birthdayCell = (d) => [...document.querySelectorAll('.cell-birthday')].find(el => el.querySelector('.cell-date-number').textContent === String(d));

function add(name, month, day) {
  fireEvent.click(screen.getByRole('button', { name: /添加生日/ }));
  const dialog = screen.getByRole('dialog');
  for (const [field, value] of Object.entries({ name, lunarMonth: month, lunarDay: day })) {
    fireEvent.change(dialog.querySelector(`input[name=${field}]`), { target: { value: String(value) } });
  }
  fireEvent.click(within(dialog).getByRole('button', { name: '保存' }));
}

describe('Cursor 跨年生日和自动提醒回归', () => {
  beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
  afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

  it.each([
    [new Date(2026, 11, 31), '2027-01-08', null],
    [new Date(2027, 0, 1), '2027-01-08', '7 天后'],
    [new Date(2027, 0, 8), '2027-01-08', '今天'],
    [new Date(2027, 0, 9), '2027-12-28', null],
  ])('恢复保存的生日并自动计算 %s', (date, expected, badge) => {
    setTime(date); seed(); render(<React.StrictMode><App /></React.StrictMode>);
    expect(list()).toHaveTextContent(`下次生日：${expected}`);
    expect(reminders()).toHaveLength(badge ? 1 : 0);
    if (badge) expect(panel()).toHaveTextContent(badge);
    expect(JSON.parse(localStorage.getItem(key))).toEqual([sample]);
    fireEvent.click(screen.getByRole('button', { name: /虚构样例/ }));
    if (expected === '2027-01-08') expect(birthdayCell(8)).toBeTruthy();
    else expect(birthdayCell(28)).toBeTruthy();
  });

  it('新增、手动扫描期间编辑和删除不产生过期提醒', () => {
    setTime(new Date(2027, 0, 1)); render(<App />);
    add('测试新增', 12, 1);
    expect(panel()).toHaveTextContent('7 天后');
    fireEvent.click(screen.getByRole('button', { name: '手动扫描' }));
    fireEvent.click(within(list()).getByRole('button', { name: '编辑' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(dialog.querySelector('input[name=lunarDay]'), { target: { value: '2' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存' }));
    expect(reminders()).toHaveLength(0); // 八天以后
    fireEvent.click(within(list()).getByRole('button', { name: '删除' }));
    act(() => vi.advanceTimersByTime(250));
    expect(reminders()).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem(key))).toEqual([]);
  });

  it('同一页面跨午夜和恢复前台后刷新，生日当天不漏提醒', () => {
    setTime(new Date(2027, 0, 7, 23, 59, 59)); seed(); render(<App />);
    expect(panel()).toHaveTextContent('1 天后');
    act(() => vi.advanceTimersByTime(1000));
    expect(panel()).toHaveTextContent('今天');
    expect(document.querySelector('.cell-today .cell-date-number')).toHaveTextContent('8');
    setTime(new Date(2027, 0, 9, 10));
    fireEvent.focus(window);
    expect(reminders()).toHaveLength(0);
    expect(list()).toHaveTextContent('2027-12-28');
  });

  it('正月初九已保存记录自动显示，手动扫描以最新日期为准', () => {
    setTime(new Date(2027, 1, 10)); seed([{ ...sample, lunarMonth: 1, lunarDay: 9 }]); render(<App />);
    expect(panel()).toHaveTextContent('4 天后');
    expect(panel()).toHaveTextContent('2027-02-14');
    setTime(new Date(2027, 1, 15));
    fireEvent.click(screen.getByRole('button', { name: '手动扫描' }));
    expect(reminders()).toHaveLength(0);
    expect(list()).toHaveTextContent('2028-02-03');
  });

  it('二月的上一农历年生日与列表、日历一致', () => {
    setTime(new Date(2027, 1, 1)); seed([{ ...sample, lunarDay: 29 }]); render(<App />);
    expect(list()).toHaveTextContent('2027-02-05');
    expect(panel()).toHaveTextContent('4 天后');
    expect(birthdayCell(5)).toBeTruthy();
  });
});
