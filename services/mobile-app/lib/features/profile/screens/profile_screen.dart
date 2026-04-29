import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/repositories/auth_repository.dart';
import '../../../app/models/user.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

/// Provider for user profile
final profileProvider = FutureProvider<User?>((ref) async {
  final authRepository = ref.watch(authRepositoryProvider);
  try {
    return await authRepository.getProfile();
  } catch (e) {
    return null;
  }
});

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profileAsync = ref.watch(profileProvider);
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon profil'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: profileAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
              const SizedBox(height: 16),
              const Text('Erreur de chargement'),
              ElevatedButton(
                onPressed: () => ref.invalidate(profileProvider),
                child: const Text('Réessayer'),
              ),
            ],
          ),
        ),
        data: (profile) {
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Profile header
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      children: [
                        CircleAvatar(
                          radius: 48,
                          backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                          child: profile?.profilePicture != null
                              ? ClipOval(
                                  child: Image.network(
                                    profile!.profilePicture!,
                                    width: 96,
                                    height: 96,
                                    fit: BoxFit.cover,
                                    errorBuilder: (context, error, stackTrace) => const Icon(
                                      Icons.person,
                                      size: 48,
                                      color: AppTheme.primaryColor,
                                    ),
                                  ),
                                )
                              : const Icon(
                                  Icons.person,
                                  size: 48,
                                  color: AppTheme.primaryColor,
                                ),
                        ),
                        const SizedBox(height: 16),
                        Text(
                          profile?.username ?? profile?.email ?? 'Utilisateur',
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          profile?.email ?? authState.user?.email ?? '',
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                color: AppTheme.textSecondary,
                              ),
                        ),
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          alignment: WrapAlignment.center,
                          children: (profile?.roles ?? []).map((role) {
                            return Chip(
                              label: Text(
                                _formatRole(role.roleName),
                                style: const TextStyle(fontSize: 12),
                              ),
                              backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                              labelStyle: const TextStyle(color: AppTheme.primaryColor),
                              padding: EdgeInsets.zero,
                              visualDensity: VisualDensity.compact,
                            );
                          }).toList(),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                // Info section
                if (profile != null) ...[
                  _SectionTitle(title: 'Informations'),
                  Card(
                    child: Column(
                      children: [
                        _InfoTile(
                          icon: Icons.badge,
                          label: 'ID',
                          value: profile.id.toString(),
                        ),
                        const Divider(height: 1),
                        _InfoTile(
                          icon: Icons.email,
                          label: 'Email',
                          value: profile.email,
                        ),
                        if (profile.phone != null) ...[
                          const Divider(height: 1),
                          _InfoTile(
                            icon: Icons.phone,
                            label: 'Téléphone',
                            value: profile.phone!,
                          ),
                        ],
                        if (profile.createdAt != null) ...[
                          const Divider(height: 1),
                          _InfoTile(
                            icon: Icons.calendar_today,
                            label: 'Inscrit le',
                            value: _formatDate(profile.createdAt!),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 24),
                // Actions
                _SectionTitle(title: 'Actions'),
                Card(
                  child: Column(
                    children: [
                      ListTile(
                        leading: const Icon(Icons.lock_outline),
                        title: const Text('Changer le mot de passe'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push(AppRoutes.forgotPassword),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 32),
                // Logout
                OutlinedButton.icon(
                  onPressed: () async {
                    final confirmed = await showDialog<bool>(
                      context: context,
                      builder: (context) => AlertDialog(
                        title: const Text('Déconnexion'),
                        content: const Text('Voulez-vous vraiment vous déconnecter ?'),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(context, false),
                            child: const Text('Annuler'),
                          ),
                          ElevatedButton(
                            onPressed: () => Navigator.pop(context, true),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.errorColor,
                            ),
                            child: const Text('Déconnexion'),
                          ),
                        ],
                      ),
                    );

                    if (confirmed == true) {
                      await ref.read(authProvider.notifier).logout();
                      if (context.mounted) {
                        context.go(AppRoutes.login);
                      }
                    }
                  },
                  icon: const Icon(Icons.logout, color: AppTheme.errorColor),
                  label: const Text('Déconnexion', style: TextStyle(color: AppTheme.errorColor)),
                  style: OutlinedButton.styleFrom(
                    side: const BorderSide(color: AppTheme.errorColor),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                ),
                const SizedBox(height: 32),
                // App info
                Text(
                  'LeBonPlan Mobile v1.0.0',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppTheme.textSecondary,
                      ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  String _formatRole(String role) {
    switch (role) {
      case 'agency_owner':
        return 'Gestionnaire';
      case 'transporter':
        return 'Transporteur';
      case 'relay_point_representative':
        return 'Point relais';
      case 'admin':
        return 'Admin';
      default:
        return role;
    }
  }

  String _formatDate(DateTime date) {
    return '${date.day}/${date.month}/${date.year}';
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(
        title,
        style: Theme.of(context).textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w600,
            ),
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  const _InfoTile({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: AppTheme.textSecondary),
      title: Text(label, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
      subtitle: Text(value, style: const TextStyle(fontWeight: FontWeight.w500)),
    );
  }
}

