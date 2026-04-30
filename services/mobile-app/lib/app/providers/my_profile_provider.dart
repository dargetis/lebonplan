import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/relay_point.dart';
import '../models/transporter.dart';
import '../repositories/logistics_repository.dart';
import 'auth_provider.dart';

/// Resolves the active transporter profile of the currently logged-in user.
///
/// Returns the first transporter linked to `state.user.id` (representantId)
/// or null if the user has none yet (= onboarding incomplete).
final myTransporterProvider = FutureProvider<Transporter?>((ref) async {
  final auth = ref.watch(authProvider);
  final userId = auth.user?.id;
  if (userId == null) return null;

  final repo = ref.watch(logisticsRepositoryProvider);
  try {
    final list = await repo.getTransportersByRepresentant(userId.toString());
    return list.isEmpty ? null : list.first;
  } catch (_) {
    return null;
  }
});

/// Convenience accessor — only the transporter ID, used as `transporterId`
/// query param on `/deliveries/my-steps`.
final myTransporterIdProvider = FutureProvider<String?>((ref) async {
  final transporter = await ref.watch(myTransporterProvider.future);
  return transporter?.id;
});

/// Resolves the active relay point profile of the currently logged-in user.
final myRelayPointProvider = FutureProvider<RelayPoint?>((ref) async {
  final auth = ref.watch(authProvider);
  final userId = auth.user?.id;
  if (userId == null) return null;

  final repo = ref.watch(logisticsRepositoryProvider);
  try {
    final list = await repo.getRelayPointsByRepresentant(userId.toString());
    return list.isEmpty ? null : list.first;
  } catch (_) {
    return null;
  }
});
