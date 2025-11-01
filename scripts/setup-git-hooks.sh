#!/bin/bash
echo "��� Installation Git Hooks..."

# Pre-commit hook
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
DOCS_STAGED=$(git diff --cached --name-only | grep -E '/docs/|^docs/')
if [ -n "$DOCS_STAGED" ]; then
    echo "❌ COMMIT BLOQUÉ - docs/ détectés: $DOCS_STAGED"
    exit 1
fi
if ! grep -q "^docs/" .gitignore 2>/dev/null && ! grep -q "^\*\*/docs/" .gitignore 2>/dev/null; then
    echo "docs/" >> .gitignore
    echo "**/docs/" >> .gitignore
    git add .gitignore
fi
exit 0
EOF

chmod +x .git/hooks/pre-commit
echo "✅ Hooks installés"
