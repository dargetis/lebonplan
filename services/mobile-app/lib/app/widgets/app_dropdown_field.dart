import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// A styled dropdown field that matches the app theme
class AppDropdownField<T> extends StatelessWidget {
  const AppDropdownField({
    super.key,
    required this.value,
    required this.items,
    required this.onChanged,
    this.labelText,
    this.hintText,
    this.helperText,
    this.isRequired = false,
    this.validator,
    this.prefixIcon,
  });

  final T? value;
  final List<AppDropdownItem<T>> items;
  final void Function(T?) onChanged;
  final String? labelText;
  final String? hintText;
  final String? helperText;
  final bool isRequired;
  final String? Function(T?)? validator;
  final IconData? prefixIcon;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final bgColor = isDark ? AppTheme.surfaceDark : Colors.white;
    final borderColor = isDark ? AppTheme.dividerDark : AppTheme.dividerColor;
    final textColor = isDark ? AppTheme.textLight : AppTheme.textPrimary;
    final secondaryTextColor = isDark ? AppTheme.textLightSecondary : AppTheme.textSecondary;
    final dropdownBgColor = isDark ? AppTheme.cardDark : Colors.white;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (labelText != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text(
              isRequired ? '$labelText *' : labelText!,
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w500,
                color: textColor,
              ),
            ),
          ),
        Container(
          decoration: BoxDecoration(
            color: bgColor,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: borderColor),
          ),
          child: DropdownButtonFormField<T>(
            initialValue: value,
            decoration: InputDecoration(
              hintText: hintText,
              hintStyle: TextStyle(color: secondaryTextColor),
              helperText: helperText,
              prefixIcon: prefixIcon != null 
                  ? Icon(prefixIcon, color: secondaryTextColor) 
                  : null,
              contentPadding: EdgeInsets.only(
                left: prefixIcon != null ? 0 : 16,
                right: 16,
                top: 14,
                bottom: 14,
              ),
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              errorBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: AppTheme.errorColor, width: 2),
              ),
              focusedErrorBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: AppTheme.errorColor, width: 2),
              ),
            ),
            dropdownColor: dropdownBgColor,
            borderRadius: BorderRadius.circular(12),
            icon: Icon(Icons.keyboard_arrow_down_rounded, color: secondaryTextColor),
            isExpanded: true,
            style: TextStyle(color: textColor, fontSize: 14),
            items: items.map((item) => DropdownMenuItem<T>(
              value: item.value,
              child: _buildMenuItem(item, textColor, secondaryTextColor),
            )).toList(),
            onChanged: onChanged,
            validator: validator ?? (isRequired 
              ? (v) => v == null ? 'Ce champ est requis' : null 
              : null),
            selectedItemBuilder: (context) => items.map((item) => 
              _buildSelectedItem(item, textColor)
            ).toList(),
          ),
        ),
      ],
    );
  }

  Widget _buildMenuItem(AppDropdownItem<T> item, Color textColor, Color secondaryTextColor) {
    return Row(
      children: [
        if (item.icon != null) ...[
          Icon(item.icon, size: 20, color: item.iconColor ?? secondaryTextColor),
          const SizedBox(width: 12),
        ],
        if (item.color != null) ...[
          Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(
              color: item.color,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 12),
        ],
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                item.label,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: textColor,
                ),
              ),
              if (item.subtitle != null)
                Text(
                  item.subtitle!,
                  style: TextStyle(
                    fontSize: 12,
                    color: secondaryTextColor,
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSelectedItem(AppDropdownItem<T> item, Color textColor) {
    return Row(
      children: [
        if (item.color != null) ...[
          Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(
              color: item.color,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 12),
        ],
        Flexible(
          child: Text(
            item.label,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w500,
              color: textColor,
            ),
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }
}

/// A dropdown item with optional icon, color, and subtitle
class AppDropdownItem<T> {
  const AppDropdownItem({
    required this.value,
    required this.label,
    this.subtitle,
    this.icon,
    this.iconColor,
    this.color,
  });

  final T value;
  final String label;
  final String? subtitle;
  final IconData? icon;
  final Color? iconColor;
  final Color? color;
}
