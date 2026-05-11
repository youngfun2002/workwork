# -*- coding: utf-8 -*-
"""
LeetCode 练习工具包
用法：在终端运行 python leetcode_practice.py
功能：按分类选择题目 → 在本地写代码 → 运行测试 → 查看结果

设计思路：每个函数是你需要完成的练习，函数体留空等你填写。
测试用例在下方，运行脚本即可验证你的解答是否正确。
"""

import time
from collections import deque, defaultdict, Counter
from typing import List, Optional


# ============================================================
# 第一部分：基础模板（必须闭着眼能写）
# ============================================================

def quick_sort(arr: List[int]) -> List[int]:
    """手写快速排序"""
    pass


def merge_sort(arr: List[int]) -> List[int]:
    """手写归并排序"""
    pass


def binary_search(arr: List[int], target: int) -> int:
    """二分查找，返回索引，-1 表示未找到"""
    pass


# ============================================================
# 第二部分：5 月必做题（第1周· 数组与哈希）
# ============================================================

def two_sum(nums: List[int], target: int) -> List[int]:
    """LC 1 — 两数之和。返回两个数的索引。要求 O(n)"""
    pass


def three_sum(nums: List[int]) -> List[List[int]]:
    """LC 15 — 三数之和。返回所有和为 0 的不重复三元组"""
    pass


def length_of_longest_substring(s: str) -> int:
    """LC 3 — 无重复字符的最长子串"""
    pass


def group_anagrams(strs: List[str]) -> List[List[str]]:
    """LC 49 — 字母异位词分组"""
    pass


def longest_consecutive(nums: List[int]) -> int:
    """LC 128 — 最长连续序列。要求 O(n)"""
    pass


# ============================================================
# 第三部分：5 月必做题（第2周· 链表与树）
# ============================================================

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def reverse_list(head: Optional[ListNode]) -> Optional[ListNode]:
    """LC 206 — 反转链表。要求迭代和递归两种方法都会"""
    pass


def merge_two_lists(l1: Optional[ListNode], l2: Optional[ListNode]) -> Optional[ListNode]:
    """LC 21 — 合并两个有序链表"""
    pass


def level_order(root: Optional[TreeNode]) -> List[List[int]]:
    """LC 102 — 二叉树的层序遍历"""
    pass


def max_depth(root: Optional[TreeNode]) -> int:
    """LC 104 — 二叉树的最大深度"""
    pass


def has_cycle(head: Optional[ListNode]) -> bool:
    """LC 141 — 环形链表。用快慢指针"""
    pass


# ============================================================
# 第四部分：ML 相关算法练习（面试高频 + 与你方向契合）
# ============================================================

def top_k_frequent(nums: List[int], k: int) -> List[int]:
    """LC 347 — 前 K 个高频元素。堆解法"""
    pass


def lru_cache():
    """LC 146 — LRU 缓存机制（在类中实现）"""
    pass


# ============================================================
# 测试框架
# ============================================================

PASSED = 0
FAILED = 0

def test(name: str, actual, expected):
    global PASSED, FAILED
    if actual == expected:
        PASSED += 1
        print(f"  ✅ {name}")
    else:
        FAILED += 1
        print(f"  ❌ {name}")
        print(f"     Expected: {expected}")
        print(f"     Got:      {actual}")


def run_tests():
    global PASSED, FAILED
    PASSED = FAILED = 0
    print("=" * 60)
    print("  LeetCode 练习自测")
    print("=" * 60)

    # 5月第1周
    print("\n📌 数组与哈希")
    test("两数之和", two_sum([2,7,11,15], 9), [0,1])
    # test("三数之和", sorted(three_sum([-1,0,1,2,-1,-4])), sorted([[-1,-1,2],[-1,0,1]]))
    # test("最长子串", length_of_longest_substring("abcabcbb"), 3)
    # test("字母异位词分组", sorted(group_anagrams(["eat","tea","tan","ate","nat","bat"])),
    #      sorted([["eat","tea","ate"],["tan","nat"],["bat"]]))
    # test("最长连续序列", longest_consecutive([100,4,200,1,3,2]), 4)

    # 基础模板
    # print("\n📌 基础排序")
    # test("快速排序", quick_sort([3,1,4,1,5,9,2,6]), [1,1,2,3,4,5,6,9])
    # test("归并排序", merge_sort([3,1,4,1,5,9,2,6]), [1,1,2,3,4,5,6,9])
    # test("二分查找-找到", binary_search([1,3,5,7,9], 5), 2)
    # test("二分查找-未找到", binary_search([1,3,5,7,9], 6), -1)

    print(f"\n{'='*60}")
    print(f"  通过: {PASSED} | 失败: {FAILED} | 总计: {PASSED+FAILED}")
    print(f"{'='*60}")

    if FAILED == 0 and PASSED > 0:
        print("\n🎉 全部通过！可以解锁下一周题目的测试用例。")
    elif PASSED == 0:
        print("\n💡 提示：取消注释更多测试用例（去掉 # 号）来测试你的代码。")


if __name__ == "__main__":
    run_tests()
