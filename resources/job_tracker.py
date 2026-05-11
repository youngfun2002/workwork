# -*- coding: utf-8 -*-
"""
求职投递追踪器
用法：python job_tracker.py
自动创建/更新 companies.csv，记录每家公司的求职进度。
"""

import csv
import os
from datetime import datetime

CSV_PATH = os.path.join(os.path.dirname(__file__), "companies.csv")

FIELDS = [
    "公司名称", "岗位名称", "岗位类型",
    "投递日期", "投递渠道", "内推人",
    "状态", "笔试日期", "一面日期", "二面日期", "Offer日期",
    "备注", "面试复盘链接"
]

STATUSES = ["待投递", "已投递", "笔试", "一面", "二面", "三面", "HR面", "Offer", "已拒", "已挂"]


def ensure_csv():
    if not os.path.exists(CSV_PATH):
        with open(CSV_PATH, "w", newline="", encoding="utf-8-sig") as f:
            writer = csv.DictWriter(f, fieldnames=FIELDS)
            writer.writeheader()
        print(f"✅ 已创建 {CSV_PATH}")
    else:
        print(f"📂 {CSV_PATH} 已存在")


def add_company():
    """交互式添加一家公司"""
    print("\n── 添加新公司 ──")
    row = {}
    for f in FIELDS:
        val = input(f"  {f}: ").strip()
        row[f] = val
    row["状态"] = row.get("状态", "") or "待投递"

    with open(CSV_PATH, "a", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writerow(row)
    print(f"✅ 已添加：{row['公司名称']} — {row['岗位名称']}")


def show_stats():
    """显示投递统计"""
    if not os.path.exists(CSV_PATH):
        print("⚠️ 还没有数据，请先添加公司。")
        return

    with open(CSV_PATH, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    if not rows:
        print("⚠️ 还没有数据。")
        return

    counts = {}
    for s in STATUSES:
        counts[s] = 0
    for r in rows:
        s = r.get("状态", "")
        if s in counts:
            counts[s] += 1

    total = len(rows)
    print(f"\n{'='*40}")
    print(f"  📊 求职进度总览（共 {total} 家）")
    print(f"{'='*40}")
    for s, c in counts.items():
        if c > 0:
            bar = "█" * min(c, 20)
            print(f"  {s:　<6s} {c:>3d}  {bar}")

    offer_count = counts.get("Offer", 0)
    rejected = counts.get("已挂", 0)
    active = total - offer_count - rejected

    print(f"{'='*40}")
    print(f"  🎯 进行中: {active} | ✅ Offer: {offer_count} | ❌ 已挂: {rejected}")
    print(f"{'='*40}")


def update_status():
    """更新某家公司的状态"""
    if not os.path.exists(CSV_PATH):
        print("⚠️ 还没有数据。")
        return

    with open(CSV_PATH, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    print("\n当前公司列表：")
    for i, r in enumerate(rows):
        print(f"  [{i}] {r['公司名称']} — {r['岗位名称']} ({r['状态']})")

    try:
        idx = int(input("\n选择序号: ").strip())
        row = rows[idx]
    except (ValueError, IndexError):
        print("❌ 无效序号")
        return

    print(f"\n可选状态: {', '.join(STATUSES)}")
    new_status = input("新状态: ").strip()
    if new_status in STATUSES:
        row["状态"] = new_status
        if new_status == "Offer":
            row["Offer日期"] = datetime.now().strftime("%Y-%m-%d")
    else:
        print(f"⚠️ 状态 '{new_status}' 不在标准列表中，但已更新")

    with open(CSV_PATH, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    print(f"✅ 已更新：{row['公司名称']} → {new_status}")


def main():
    ensure_csv()

    while True:
        print(f"\n{'─'*30}")
        print("  求职追踪器")
        print(f"{'─'*30}")
        print("  1. 添加公司")
        print("  2. 查看统计")
        print("  3. 更新状态")
        print("  4. 退出")
        choice = input("\n  选择: ").strip()

        if choice == "1":
            add_company()
        elif choice == "2":
            show_stats()
        elif choice == "3":
            update_status()
        elif choice == "4":
            print("👋 加油！")
            break
        else:
            print("❌ 无效选择")


if __name__ == "__main__":
    main()
