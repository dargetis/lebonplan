import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/user.dart';
import '../repositories/auth_repository.dart';
import '../theme/app_theme.dart';

/// A search field for selecting users by email or username
/// Similar to ResourceSearchSelect in admin-app
class UserSearchField extends ConsumerStatefulWidget {
  const UserSearchField({
    super.key,
    required this.onSelected,
    this.initialUserId,
    this.initialDisplayText,
    this.labelText = 'Représentant',
    this.hintText = 'Rechercher par email ou username...',
    this.helperText,
    this.roleFilter,
    this.isRequired = false,
    this.minSearchChars = 2,
  });

  /// Callback when a user is selected
  final void Function(User? user) onSelected;

  /// Initial user ID (for edit mode)
  final String? initialUserId;

  /// Initial display text (for edit mode)
  final String? initialDisplayText;

  /// Label text for the field
  final String labelText;

  /// Hint text for the field
  final String hintText;

  /// Helper text below the field
  final String? helperText;

  /// Filter users by role (e.g., 'transporter', 'relay_point_representative')
  final String? roleFilter;

  /// Whether the field is required
  final bool isRequired;

  /// Minimum characters before search is triggered
  final int minSearchChars;

  @override
  ConsumerState<UserSearchField> createState() => _UserSearchFieldState();
}

class _UserSearchFieldState extends ConsumerState<UserSearchField> {
  final _controller = TextEditingController();
  final _focusNode = FocusNode();
  final _layerLink = LayerLink();

  Timer? _debounceTimer;
  bool _isLoading = false;
  List<User> _searchResults = [];
  User? _selectedUser;
  OverlayEntry? _overlayEntry;

  @override
  void initState() {
    super.initState();
    if (widget.initialDisplayText != null) {
      _controller.text = widget.initialDisplayText!;
    }
    _focusNode.addListener(_onFocusChange);
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.removeListener(_onFocusChange);
    _focusNode.dispose();
    _debounceTimer?.cancel();
    _removeOverlay();
    super.dispose();
  }

  void _onFocusChange() {
    if (!_focusNode.hasFocus) {
      // Delay to allow tap on overlay item
      Future.delayed(const Duration(milliseconds: 200), () {
        if (mounted && !_focusNode.hasFocus) {
          _removeOverlay();
        }
      });
    }
  }

  void _onSearchChanged(String query) {
    _debounceTimer?.cancel();

    if (query.length < widget.minSearchChars) {
      _removeOverlay();
      setState(() {
        _searchResults = [];
        _isLoading = false;
      });
      return;
    }

    setState(() => _isLoading = true);

    _debounceTimer = Timer(const Duration(milliseconds: 300), () async {
      if (!mounted) return;

      try {
        final repository = ref.read(authRepositoryProvider);
        final results = await repository.searchUsers(
          query: query,
          role: widget.roleFilter,
          limit: 10,
        );

        if (mounted) {
          setState(() {
            _searchResults = results;
            _isLoading = false;
          });
          _showOverlay();
        }
      } catch (e) {
        if (mounted) {
          setState(() {
            _searchResults = [];
            _isLoading = false;
          });
        }
      }
    });
  }

  void _showOverlay() {
    _removeOverlay();

    if (_searchResults.isEmpty && !_isLoading) {
      // Show "no results" overlay
      _overlayEntry = OverlayEntry(
        builder: (context) => _buildOverlay(showNoResults: true),
      );
    } else {
      _overlayEntry = OverlayEntry(
        builder: (context) => _buildOverlay(),
      );
    }

    Overlay.of(context).insert(_overlayEntry!);
  }

  void _removeOverlay() {
    _overlayEntry?.remove();
    _overlayEntry = null;
  }

  Widget _buildOverlay({bool showNoResults = false}) {
    final renderBox = context.findRenderObject() as RenderBox;
    final size = renderBox.size;
    
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final bgColor = isDark ? AppTheme.cardDark : Colors.white;
    final borderColor = isDark ? AppTheme.dividerDark : AppTheme.dividerColor;

    return Positioned(
      width: size.width,
      child: CompositedTransformFollower(
        link: _layerLink,
        showWhenUnlinked: false,
        offset: Offset(0, size.height + 4),
        child: Material(
          elevation: 8,
          borderRadius: BorderRadius.circular(12),
          color: bgColor,
          child: Container(
            constraints: const BoxConstraints(maxHeight: 250),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: borderColor),
            ),
            child: showNoResults
                ? _buildNoResultsWidget()
                : _isLoading
                    ? _buildLoadingWidget()
                    : _buildResultsList(),
          ),
        ),
      ),
    );
  }

  Widget _buildLoadingWidget() {
    return const Padding(
      padding: EdgeInsets.all(16),
      child: Center(
        child: SizedBox(
          width: 24,
          height: 24,
          child: CircularProgressIndicator(strokeWidth: 2),
        ),
      ),
    );
  }

  Widget _buildNoResultsWidget() {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final textColor = isDark ? AppTheme.textLightSecondary : AppTheme.textSecondary;
    
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Center(
        child: Text(
          'Aucun utilisateur trouvé',
          style: TextStyle(color: textColor),
        ),
      ),
    );
  }

  Widget _buildResultsList() {
    return ListView.builder(
      padding: const EdgeInsets.symmetric(vertical: 4),
      shrinkWrap: true,
      itemCount: _searchResults.length,
      itemBuilder: (context, index) {
        final user = _searchResults[index];
        return _UserListTile(
          user: user,
          onTap: () => _selectUser(user),
        );
      },
    );
  }

  void _selectUser(User user) {
    setState(() {
      _selectedUser = user;
      _controller.text = user.username ?? user.email;
    });
    _removeOverlay();
    widget.onSelected(user);
    _focusNode.unfocus();
  }

  void _clearSelection() {
    setState(() {
      _selectedUser = null;
      _controller.clear();
    });
    widget.onSelected(null);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final textColor = isDark ? AppTheme.textLight : AppTheme.textPrimary;

    return CompositedTransformTarget(
      link: _layerLink,
      child: TextFormField(
        controller: _controller,
        focusNode: _focusNode,
        style: TextStyle(color: textColor),
        decoration: InputDecoration(
          labelText: widget.isRequired ? '${widget.labelText} *' : widget.labelText,
          hintText: widget.hintText,
          helperText: widget.helperText,
          prefixIcon: const Icon(Icons.search),
          suffixIcon: _controller.text.isNotEmpty
              ? IconButton(
                  icon: Icon(
                    _selectedUser != null ? Icons.check_circle : Icons.clear,
                    color: _selectedUser != null ? AppTheme.successColor : null,
                  ),
                  onPressed: _clearSelection,
                )
              : _isLoading
                  ? const Padding(
                      padding: EdgeInsets.all(12),
                      child: SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    )
                  : null,
        ),
        onChanged: (value) {
          if (_selectedUser != null && value != (_selectedUser!.username ?? _selectedUser!.email)) {
            // User is typing after a selection, clear selection
            setState(() {
              _selectedUser = null;
            });
            widget.onSelected(null);
          }
          _onSearchChanged(value);
        },
        validator: widget.isRequired
            ? (value) {
                if (_selectedUser == null) {
                  return 'Veuillez sélectionner un utilisateur';
                }
                return null;
              }
            : null,
      ),
    );
  }
}

/// List tile for a user in the search results
class _UserListTile extends StatelessWidget {
  const _UserListTile({
    required this.user,
    required this.onTap,
  });

  final User user;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final textColor = isDark ? AppTheme.textLight : AppTheme.textPrimary;
    final secondaryTextColor = isDark ? AppTheme.textLightSecondary : AppTheme.textSecondary;

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            CircleAvatar(
              radius: 18,
              backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.15),
              backgroundImage: user.profilePicture != null
                  ? NetworkImage(user.profilePicture!)
                  : null,
              child: user.profilePicture == null
                  ? Text(
                      (user.username ?? user.email).substring(0, 1).toUpperCase(),
                      style: const TextStyle(
                        color: AppTheme.primaryLight,
                        fontWeight: FontWeight.bold,
                      ),
                    )
                  : null,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    user.username ?? user.email,
                    style: TextStyle(
                      fontWeight: FontWeight.w500,
                      fontSize: 14,
                      color: textColor,
                    ),
                  ),
                  if (user.username != null)
                    Text(
                      user.email,
                      style: TextStyle(
                        fontSize: 12,
                        color: secondaryTextColor,
                      ),
                    ),
                ],
              ),
            ),
            // Show roles
            if (user.roles.isNotEmpty)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppTheme.primaryColor.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  _formatRole(user.roles.first.roleName),
                  style: const TextStyle(
                    fontSize: 10,
                    color: AppTheme.primaryLight,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  String _formatRole(String role) {
    switch (role) {
      case 'transporter':
        return 'Transporteur';
      case 'relay_point_representative':
        return 'Point relais';
      case 'agency_owner':
        return 'Agence';
      case 'admin':
        return 'Admin';
      default:
        return role;
    }
  }
}
