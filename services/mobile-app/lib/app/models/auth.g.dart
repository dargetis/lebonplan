// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'auth.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Map<String, dynamic> _$LoginRequestToJson(LoginRequest instance) =>
    <String, dynamic>{'email': instance.email, 'password': instance.password};

Map<String, dynamic> _$RegisterRequestToJson(RegisterRequest instance) =>
    <String, dynamic>{'email': instance.email, 'password': instance.password};

Map<String, dynamic> _$VerifyAccountRequestToJson(
  VerifyAccountRequest instance,
) => <String, dynamic>{'email': instance.email, 'code': instance.code};

Map<String, dynamic> _$ResendCodeRequestToJson(ResendCodeRequest instance) =>
    <String, dynamic>{'email': instance.email};

Map<String, dynamic> _$ForgetPasswordEmailRequestToJson(
  ForgetPasswordEmailRequest instance,
) => <String, dynamic>{'email': instance.email};

Map<String, dynamic> _$VerifyResetCodeRequestToJson(
  VerifyResetCodeRequest instance,
) => <String, dynamic>{'email': instance.email, 'code': instance.code};

Map<String, dynamic> _$ResetPasswordRequestToJson(
  ResetPasswordRequest instance,
) => <String, dynamic>{'newPassword': instance.newPassword};

LoginData _$LoginDataFromJson(Map<String, dynamic> json) => LoginData(
  token: json['token'] as String,
  user: LoginUser.fromJson(json['user'] as Map<String, dynamic>),
);

Map<String, dynamic> _$LoginDataToJson(LoginData instance) => <String, dynamic>{
  'token': instance.token,
  'user': instance.user,
};

LoginUser _$LoginUserFromJson(Map<String, dynamic> json) => LoginUser(
  id: (json['id'] as num).toInt(),
  email: json['email'] as String,
  roles: (json['roles'] as List<dynamic>).map((e) => e as String).toList(),
);

Map<String, dynamic> _$LoginUserToJson(LoginUser instance) => <String, dynamic>{
  'id': instance.id,
  'email': instance.email,
  'roles': instance.roles,
};

VerifyResetCodeData _$VerifyResetCodeDataFromJson(Map<String, dynamic> json) =>
    VerifyResetCodeData(token: json['token'] as String);

Map<String, dynamic> _$VerifyResetCodeDataToJson(
  VerifyResetCodeData instance,
) => <String, dynamic>{'token': instance.token};
