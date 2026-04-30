import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/app_drawer.dart';
import '../../kyc/widgets/kyc_banner.dart';
import '../../kyc/widgets/kyc_gate.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final activeRole = authState.activeRole;

    final isAgencyOwner = activeRole == 'agency_owner';
    final isTransporter = activeRole == 'transporter';
    final isRelayPointRep = activeRole == 'relay_point_representative';
    final hasMultipleRoles = authState.hasMultipleMobileRoles;

    Future<void> guardedNavigate(String route) async {
      if (!await KycGate.ensure(context, ref)) return;
      if (context.mounted) context.push(route);
    }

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
              _WelcomeCard(
                email: authState.user?.email ?? '',
                activeRole: activeRole,
                hasMultipleRoles: hasMultipleRoles,
                onChangeRole: () => ref.read(authProvider.notifier).requestRoleSelection(),
              ),
              const SizedBox(height: 16),

              // KYC progress banner — only renders when relevant.
              const KycBanner(),

              const SizedBox(height: 8),

              // Core actions
              const _SectionTitle('Actions'),
              const SizedBox(height: 8),
              _ActionCard(
                icon: Icons.qr_code_scanner,
                title: 'Scanner un colis',
                subtitle: 'QR code ou saisie manuelle',
                color: AppTheme.accentColor,
                onTap: () => guardedNavigate(AppRoutes.scan),
              ),
              const SizedBox(height: 10),
              _ActionCard(
                icon: Icons.search,
                title: 'Suivi de colis',
                subtitle: 'Rechercher un colis par code',
                color: AppTheme.warningColor,
                onTap: () => context.push(AppRoutes.tracking),
              ),
              const SizedBox(height: 10),
              _ActionCard(
                icon: Icons.store_mall_directory,
                title: 'Trouver un point relais',
                subtitle: 'Rechercher par ville ou adresse',
                color: AppTheme.successColor,
                onTap: () => context.push(AppRoutes.searchRelayPoints),
              ),

              // Transporter section
              if (isTransporter) ...[
                const SizedBox(height: 24),
                const _SectionTitle('Transporteur'),
                const SizedBox(height: 8),
                _ActionCard(
                  icon: Icons.local_shipping,
                  title: 'Mes livraisons',
                  subtitle: 'Voir mes étapes et colis à transporter',
                  color: AppTheme.primaryLight,
                  onTap: () => guardedNavigate(AppRoutes.myDeliveries),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.two_wheeler,
                  title: 'Ajouter un véhicule',
                  subtitle: 'Enregistrer un nouveau profil transporteur',
                  color: AppTheme.accentColor,
                  onTap: () => context.push(AppRoutes.becomeTransporter),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.business_center,
                  title: 'Rejoindre une agence',
                  subtitle: 'Saisir un code d\'invitation pour vous rattacher',
                  color: AppTheme.primaryLight,
                  onTap: () => context.push(AppRoutes.joinAgency),
                ),
              ],

              // Relay point section
              if (isRelayPointRep) ...[
                const SizedBox(height: 24),
                const _SectionTitle('Point relais'),
                const SizedBox(height: 8),
                _ActionCard(
                  icon: Icons.store,
                  title: 'Mon point relais',
                  subtitle: 'Gérer les colis et voir le statut',
                  color: AppTheme.successColor,
                  onTap: () => guardedNavigate(AppRoutes.myRelayPoint),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.add_business,
                  title: 'Créer un point relais',
                  subtitle: 'Ajouter un nouveau point relais',
                  color: AppTheme.successColor,
                  onTap: () => context.push(AppRoutes.becomeRelayPoint),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.business_center,
                  title: 'Rejoindre une agence',
                  subtitle: 'Saisir un code d\'invitation pour vous rattacher',
                  color: AppTheme.primaryLight,
                  onTap: () => context.push(AppRoutes.joinAgency),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.inventory_2,
                  title: 'Mes colis',
                  subtitle: 'Vue colis de toutes vos livraisons',
                  color: AppTheme.primaryLight,
                  onTap: () => context.push(AppRoutes.transporterMyPackages),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.storefront,
                  title: 'Tâches disponibles',
                  subtitle: 'Marketplace relay-to-relay à réclamer',
                  color: AppTheme.accentColor,
                  onTap: () => guardedNavigate(AppRoutes.transporterMarketplace),
                ),
              ],

              // Agency section
              if (isAgencyOwner) ...[
                const SizedBox(height: 24),
                const _SectionTitle('Agence'),
                const SizedBox(height: 8),
                _ActionCard(
                  icon: Icons.business,
                  title: 'Mon agence',
                  subtitle: 'Gérer mon agence de transport',
                  color: AppTheme.primaryColor,
                  onTap: () => context.push(AppRoutes.myAgency),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.local_shipping,
                  title: 'Transporteurs',
                  subtitle: 'Gérer les transporteurs de l\'agence',
                  color: AppTheme.primaryLight,
                  onTap: () => context.push(AppRoutes.agencyTransporters),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.store,
                  title: 'Points relais',
                  subtitle: 'Gérer les points relais de l\'agence',
                  color: AppTheme.successColor,
                  onTap: () => context.push(AppRoutes.agencyRelayPoints),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.qr_code_2,
                  title: 'Code d\'invitation',
                  subtitle: 'Partager le code de rattachement',
                  color: AppTheme.warningColor,
                  onTap: () => context.push(AppRoutes.agencyInvitationCode),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.inbox,
                  title: 'Demandes reçues',
                  subtitle: 'Approuver ou rejeter les rattachements',
                  color: AppTheme.primaryLight,
                  onTap: () => context.push(AppRoutes.agencyAttachmentInbox),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.local_shipping_outlined,
                  title: 'Livraisons agence',
                  subtitle: 'Toutes les livraisons liées à votre réseau',
                  color: AppTheme.warningColor,
                  onTap: () => context.push(AppRoutes.agencyDeliveries),
                ),
                const SizedBox(height: 10),
                _ActionCard(
                  icon: Icons.swap_horiz,
                  title: 'Transport relay-to-relay',
                  subtitle: 'Affecter vos transporteurs aux tâches',
                  color: AppTheme.successColor,
                  onTap: () => context.push(AppRoutes.agencyTransportTasks),
                ),
              ],

              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}

class _WelcomeCard extends StatelessWidget {
  const _WelcomeCard({
    required this.email,
    required this.activeRole,
    required this.hasMultipleRoles,
    required this.onChangeRole,
  });

  final String email;
  final String? activeRole;
  final bool hasMultipleRoles;
  final VoidCallback onChangeRole;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [AppTheme.primaryColor, AppTheme.primaryDark],
          ),
          borderRadius: BorderRadius.circular(16),
        ),
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Bienvenue !',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text(email, style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.white70)),
            if (activeRole != null) ...[
              const SizedBox(height: 12),
              Row(children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(color: AppTheme.accentColor, borderRadius: BorderRadius.circular(6)),
                  child: Text(_formatRole(activeRole!),
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.secondaryColor)),
                ),
                if (hasMultipleRoles) ...[
                  const SizedBox(width: 8),
                  GestureDetector(
                    onTap: onChangeRole,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(6)),
                      child: const Row(mainAxisSize: MainAxisSize.min, children: [
                        Icon(Icons.swap_horiz, size: 14, color: Colors.white),
                        SizedBox(width: 4),
                        Text('Changer', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: Colors.white)),
                      ]),
                    ),
                  ),
                ],
              ]),
            ],
          ],
        ),
      ),
    );
  }

  String _formatRole(String role) {
    switch (role) {
      case 'agency_owner': return 'Gestionnaire';
      case 'transporter': return 'Transporteur';
      case 'relay_point_representative': return 'Point relais';
      case 'admin': return 'Admin';
      default: return role;
    }
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.title);
  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(
      title.toUpperCase(),
      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppTheme.textLightSecondary, letterSpacing: 1.5),
    );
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
          child: Row(children: [
            Container(
              width: 48, height: 48,
              decoration: BoxDecoration(color: color.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
              child: Icon(icon, color: color, size: 24),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
                const SizedBox(height: 2),
                Text(subtitle, style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppTheme.textLightSecondary)),
              ]),
            ),
            const Icon(Icons.chevron_right, color: AppTheme.textLightSecondary),
          ]),
        ),
      ),
    );
  }
}
