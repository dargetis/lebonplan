import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/app_drawer.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final userRoles = authState.user?.roles ?? [];

    final isAgencyOwner = userRoles.contains('agency_owner');
    final isTransporter = userRoles.contains('transporter');
    final isRelayPointRep = userRoles.contains('relay_point_representative');

    return Scaffold(
      appBar: AppBar(
        title: const Text('LeBonPlan'),
        leading: Builder(
          builder: (context) => IconButton(
            icon: const Icon(Icons.menu),
            onPressed: () => Scaffold.of(context).openDrawer(),
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.person_outline),
            onPressed: () => context.push(AppRoutes.profile),
          ),
        ],
      ),
      drawer: const AppDrawer(),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Welcome card
              Card(
                child: Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [
                        AppTheme.primaryColor,
                        AppTheme.primaryDark,
                      ],
                    ),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Bienvenue !',
                        style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        authState.user?.email ?? '',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: Colors.white70,
                            ),
                      ),
                      if (userRoles.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          children: userRoles.map((role) {
                            return Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: AppTheme.accentColor,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                _formatRole(role),
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: AppTheme.secondaryColor,
                                ),
                              ),
                            );
                          }).toList(),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),

              // Main action: Scan
              _ActionCard(
                icon: Icons.qr_code_scanner,
                title: 'Scanner un colis',
                subtitle: 'Scannez le QR code pour prendre en charge',
                color: AppTheme.accentColor,
                onTap: () => context.push(AppRoutes.scan),
              ),
              const SizedBox(height: 16),

              // Role-specific actions
              if (isTransporter) ...[
                _ActionCard(
                  icon: Icons.local_shipping,
                  title: 'Mes livraisons',
                  subtitle: 'Voir mes colis à transporter',
                  color: AppTheme.primaryLight,
                  onTap: () => context.push(AppRoutes.myDeliveries),
                ),
                const SizedBox(height: 16),
              ],

              if (isRelayPointRep) ...[
                _ActionCard(
                  icon: Icons.store,
                  title: 'Mon point relais',
                  subtitle: 'Gérer les colis de mon point relais',
                  color: AppTheme.successColor,
                  onTap: () => context.push(AppRoutes.myRelayPoint),
                ),
                const SizedBox(height: 16),
              ],

              if (isAgencyOwner) ...[
                _ActionCard(
                  icon: Icons.business,
                  title: 'Mon agence',
                  subtitle: 'Gérer mon agence de transport',
                  color: AppTheme.primaryColor,
                  onTap: () => context.push(AppRoutes.myAgency),
                ),
                const SizedBox(height: 16),
              ],

              // Tracking (available for all)
              _ActionCard(
                icon: Icons.search,
                title: 'Suivi de colis',
                subtitle: 'Rechercher un colis par code',
                color: AppTheme.warningColor,
                onTap: () => context.push(AppRoutes.tracking),
              ),
            ],
          ),
        ),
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
}

class _ActionCard extends StatelessWidget {
  const _ActionCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.color,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 2,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(icon, color: color, size: 28),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.textLightSecondary,
                          ),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: AppTheme.textLightSecondary),
            ],
          ),
        ),
      ),
    );
  }
}
