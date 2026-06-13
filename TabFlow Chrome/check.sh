#!/bin/bash
# TabFlow - 最小构建检查脚本
# 用法: bash check.sh

set -e
cd "$(dirname "$0")"

echo "=== TabFlow Build Check ==="
echo ""

# 1. JS 语法检查
echo "[1/4] JS 语法检查..."
FAIL=0
for f in *.js; do
  if ! node -c "$f" 2>&1; then
    FAIL=1
  fi
done
if [ $FAIL -eq 0 ]; then
  echo "  ✓ 所有 JS 文件语法正确"
fi

# 2. 检查写死版本号
echo ""
echo "[2/4] 检查写死版本号..."
FOUND=$(grep -rn "const VERSION\s*=" *.js || true)
if [ -n "$FOUND" ]; then
  echo "  ✗ 发现写死版本号:"
  echo "$FOUND"
  exit 1
else
  echo "  ✓ 无写死版本号"
fi

# 3. 检查 chrome.* 直接调用（应全部走 ext.*）
echo ""
echo "[3/4] 检查 chrome.* 直接调用..."
FOUND=$(grep -rn "chrome\.\(tabs\|windows\|storage\|runtime\|tabGroups\)" *.js --include="*.js" | grep -v "browser-api.js" | grep -v "background.js" | grep -vE "^\S+:\s*(//|\*)" || true)
if [ -n "$FOUND" ]; then
  echo "  ✗ 发现 chrome.* 直接调用:"
  echo "$FOUND"
  exit 1
else
  echo "  ✓ 无 chrome.* 直接调用"
fi

# 4. 检查 alert() 直接调用
echo ""
echo "[4/4] 检查 alert() 直接调用..."
FOUND=$(grep -rn "alert(" *.js | grep -v "showToast" | grep -v "// " | grep -v "fallback" || true)
if [ -n "$FOUND" ]; then
  echo "  ⚠ 发现 alert() 调用 (非 fallback):"
  echo "$FOUND"
else
  echo "  ✓ 无 alert() 直接调用"
fi

echo ""
echo "=== Check Complete ==="
