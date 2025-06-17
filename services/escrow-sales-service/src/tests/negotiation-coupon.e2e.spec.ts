/**
 * Tests E2E pour les Coupons de Négociation
 * 
 * PRÉREQUIS : Le serveur dev doit tourner sur le port 3004
 * Commande : npm run start:dev
 * 
 * Ces tests utilisent le serveur réel avec toutes ses dépendances
 */

import * as request from 'supertest';

const BASE_URL = 'http://localhost:3004';

// Données de test
const testData = {
    buyerId: 'e2e_buyer_001',
    sellerId: '', // Sera rempli dynamiquement
    announceId: 'e2e_announce_001',
    proposedPrice: 13000000, // 130,000 FCFA
    finalPrice1: 12000000,   // 120,000 FCFA
    finalPrice2: 11000000,   // 110,000 FCFA
    negotiationId: '',
    couponId1: '',
    couponCode1: '',
    couponId2: '',
    couponCode2: ''
};

describe('Negotiation Coupon E2E Tests', () => {

    beforeAll(() => {
        console.log('🚀 Démarrage des tests E2E');
        console.log(`📡 Serveur attendu sur : ${BASE_URL}`);
        console.log('⚠️  Assurez-vous que le serveur dev tourne avec : npm run start:dev\n');
    });

    describe('🎯 Scénario complet E2E', () => {

        it('should complete full workflow: Negotiation → Coupon → Update → Cart', async () => {
            console.log('\n=== DÉBUT DU SCÉNARIO E2E COMPLET ===\n');

            // === ÉTAPE 1 : Créer une négociation ===
            console.log('📝 ÉTAPE 1 : Création de la négociation');

            const negotiationResponse = await request(BASE_URL)
                .post('/v1/negotiations')
                .send({
                    buyerId: testData.buyerId,
                    announceId: testData.announceId,
                    proposedPrice: testData.proposedPrice
                })
                .expect(201);

            testData.negotiationId = negotiationResponse.body.negotiationId;
            testData.sellerId = negotiationResponse.body.sellerId;

            expect(negotiationResponse.body).toMatchObject({
                negotiationId: expect.any(String),
                buyerId: testData.buyerId,
                sellerId: expect.any(String),
                announceId: testData.announceId,
                proposedPrice: testData.proposedPrice,
                status: 'PENDING'
            });

            console.log(`   ✅ Négociation créée : ${testData.negotiationId}`);
            console.log(`   👤 Seller automatique : ${testData.sellerId}\n`);

            // === ÉTAPE 2 : Seller crée un premier coupon ===
            console.log('🎫 ÉTAPE 2 : Seller crée le premier coupon');

            const coupon1Response = await request(BASE_URL)
                .post(`/v1/negotiations/${testData.negotiationId}/coupons`)
                .send({
                    negotiationId: testData.negotiationId,
                    sellerId: testData.sellerId,
                    finalPrice: testData.finalPrice1
                })
                .expect(201);

            testData.couponId1 = coupon1Response.body.couponId;
            testData.couponCode1 = coupon1Response.body.code;

            expect(coupon1Response.body).toMatchObject({
                couponId: expect.any(String),
                code: expect.stringMatching(/^[A-Z0-9]{6,8}$/),
                negotiationId: testData.negotiationId,
                finalPrice: testData.finalPrice1,
                finalPriceInFCFA: testData.finalPrice1 / 100,
                discountPercentage: 20,
                message: expect.stringContaining('Coupon created successfully')
            });

            console.log(`   ✅ Coupon 1 créé : ${testData.couponCode1}`);
            console.log(`   💰 Prix : ${coupon1Response.body.finalPriceInFCFA} FCFA (${coupon1Response.body.discountPercentage}% remise)\n`);

            // === ÉTAPE 3 : Buyer consulte le coupon ===
            console.log('👀 ÉTAPE 3 : Buyer consulte le coupon');

            const getCoupon1Response = await request(BASE_URL)
                .get(`/v1/negotiations/${testData.negotiationId}/coupons/user/${testData.buyerId}`)
                .expect(200);

            expect(getCoupon1Response.body).toMatchObject({
                couponId: testData.couponId1,
                code: testData.couponCode1,
                isActive: true,
                canBeUsed: true,
                discountPercentage: 20
            });

            console.log(`   ✅ Coupon consulté avec succès`);
            console.log(`   🔄 Statut : ${getCoupon1Response.body.status}\n`);

            // === ÉTAPE 4 : Seller met à jour le coupon (meilleur prix) ===
            console.log('🔄 ÉTAPE 4 : Seller propose un meilleur prix');

            const coupon2Response = await request(BASE_URL)
                .post(`/v1/negotiations/${testData.negotiationId}/coupons`)
                .send({
                    negotiationId: testData.negotiationId,
                    sellerId: testData.sellerId,
                    finalPrice: testData.finalPrice2
                })
                .expect(201);

            testData.couponId2 = coupon2Response.body.couponId;
            testData.couponCode2 = coupon2Response.body.code;

            expect(coupon2Response.body).toMatchObject({
                couponId: expect.any(String),
                code: expect.stringMatching(/^[A-Z0-9]{6,8}$/),
                finalPrice: testData.finalPrice2,
                discountPercentage: 27
            });

            expect(testData.couponId2).not.toBe(testData.couponId1);
            expect(testData.couponCode2).not.toBe(testData.couponCode1);

            console.log(`   ✅ Coupon 2 créé : ${testData.couponCode2}`);
            console.log(`   💰 Nouveau prix : ${coupon2Response.body.finalPriceInFCFA} FCFA (${coupon2Response.body.discountPercentage}% remise)`);
            console.log(`   🔄 Ancien coupon ${testData.couponCode1} remplacé\n`);

            // === ÉTAPE 5 : Vérifier que le nouveau coupon est actif ===
            console.log('🔍 ÉTAPE 5 : Vérification du remplacement');

            const getUpdatedCouponResponse = await request(BASE_URL)
                .get(`/v1/negotiations/${testData.negotiationId}/coupons/user/${testData.buyerId}`)
                .expect(200);

            expect(getUpdatedCouponResponse.body.couponId).toBe(testData.couponId2);
            expect(getUpdatedCouponResponse.body.code).toBe(testData.couponCode2);

            console.log(`   ✅ Seul le nouveau coupon ${testData.couponCode2} est actif\n`);

            // === ÉTAPE 6 : Utiliser le coupon dans le panier ===
            console.log('🛒 ÉTAPE 6 : Buyer utilise le coupon dans son panier');

            const cartResponse = await request(BASE_URL)
                .post('/v1/carts/add')
                .send({
                    buyerId: testData.buyerId,
                    announceId: testData.announceId,
                    quantity: 1,
                    couponId: testData.couponId2
                })
                .expect(201);

            expect(cartResponse.body).toMatchObject({
                cartId: expect.any(String),
                itemId: expect.any(String),
                totalItems: 1,
                totalAmount: testData.finalPrice2,
                message: expect.stringContaining('27% discount')
            });

            console.log(`   ✅ Article ajouté au panier avec coupon`);
            console.log(`   🛒 Panier ID : ${cartResponse.body.cartId}`);
            console.log(`   💰 Total : ${cartResponse.body.totalAmount / 100} FCFA\n`);

            // === ÉTAPE 7 : Consulter le panier final ===
            console.log('📋 ÉTAPE 7 : Consultation du panier final');

            const finalCartResponse = await request(BASE_URL)
                .get(`/v1/carts/${testData.buyerId}`)
                .expect(200);

            expect(finalCartResponse.body).toMatchObject({
                cartId: expect.any(String),
                buyerId: testData.buyerId,
                totalItems: 1,
                totalAmount: testData.finalPrice2,
                isEmpty: false
            });

            expect(finalCartResponse.body.items).toHaveLength(1);
            expect(finalCartResponse.body.items[0]).toMatchObject({
                announceId: testData.announceId,
                quantity: 1,
                unitPrice: testData.finalPrice2,
                couponId: testData.couponId2
            });

            console.log(`   ✅ Panier consulté avec succès`);
            console.log(`   📦 Articles : ${finalCartResponse.body.totalItems}`);
            console.log(`   💰 Total : ${finalCartResponse.body.totalAmount / 100} FCFA`);
            console.log(`   🎫 Coupon appliqué : ${testData.couponCode2}\n`);

            console.log('🎉 === SCÉNARIO E2E TERMINÉ AVEC SUCCÈS ===\n');

            // === RÉSUMÉ FINAL ===
            console.log('📊 RÉSUMÉ :');
            console.log(`   - Négociation : ${testData.negotiationId}`);
            console.log(`   - Coupon final : ${testData.couponCode2}`);
            console.log(`   - Prix original : 150,000 FCFA`);
            console.log(`   - Prix final : ${testData.finalPrice2 / 100} FCFA`);
            console.log(`   - Économie : ${(15000000 - testData.finalPrice2) / 100} FCFA (27%)`);
            console.log(`   - Panier : ${cartResponse.body.cartId}\n`);

        }, 30000); // Timeout de 30 secondes

    });

    describe('🔒 Tests de sécurité E2E', () => {

        beforeAll(async () => {
            // Créer une négociation pour les tests de sécurité
            const negotiationResponse = await request(BASE_URL)
                .post('/v1/negotiations')
                .send({
                    buyerId: 'security_buyer',
                    announceId: 'security_announce',
                    proposedPrice: 13000000
                });

            testData.negotiationId = negotiationResponse.body.negotiationId;
            testData.sellerId = negotiationResponse.body.sellerId;
        });

        it('should reject unauthorized seller (403)', async () => {
            await request(BASE_URL)
                .post(`/v1/negotiations/${testData.negotiationId}/coupons`)
                .send({
                    negotiationId: testData.negotiationId,
                    sellerId: 'unauthorized_seller',
                    finalPrice: 12000000
                })
                .expect(403)
                .expect((res) => {
                    expect(res.body.message).toContain('Not authorized');
                });

            console.log('   ✅ Seller non autorisé rejeté (403)');
        });

        it('should reject final price greater than original (409)', async () => {
            await request(BASE_URL)
                .post(`/v1/negotiations/${testData.negotiationId}/coupons`)
                .send({
                    negotiationId: testData.negotiationId,
                    sellerId: testData.sellerId,
                    finalPrice: 20000000 // Plus cher que l'original
                })
                .expect(409)
                .expect((res) => {
                    expect(res.body.message).toContain('greater than original price');
                });

            console.log('   ✅ Prix supérieur à l\'original rejeté (409)');
        });

        it('should reject unauthorized user viewing coupon (403)', async () => {
            // D'abord créer un coupon
            await request(BASE_URL)
                .post(`/v1/negotiations/${testData.negotiationId}/coupons`)
                .send({
                    negotiationId: testData.negotiationId,
                    sellerId: testData.sellerId,
                    finalPrice: 12000000
                })
                .expect(201);

            // Puis essayer d'y accéder avec un utilisateur non autorisé
            await request(BASE_URL)
                .get(`/v1/negotiations/${testData.negotiationId}/coupons/user/unauthorized_user`)
                .expect(403)
                .expect((res) => {
                    expect(res.body.message).toContain('Not authorized');
                });

            console.log('   ✅ Accès non autorisé au coupon rejeté (403)');
        });
    });

    describe('📊 Tests d\'état E2E', () => {

        it('should return null for negotiation without coupon', async () => {
            // Créer une négociation sans coupon
            const negotiationResponse = await request(BASE_URL)
                .post('/v1/negotiations')
                .send({
                    buyerId: 'no_coupon_buyer',
                    announceId: 'no_coupon_announce',
                    proposedPrice: 13000000
                });

            const response = await request(BASE_URL)
                .get(`/v1/negotiations/${negotiationResponse.body.negotiationId}/coupons/user/no_coupon_buyer`)
                .expect(200);

            expect(response.body).toBeNull();
            console.log('   ✅ Retourne null pour négociation sans coupon');
        });

        it('should handle invalid negotiation ID (404)', async () => {
            await request(BASE_URL)
                .post('/v1/negotiations/invalid_negotiation_id/coupons')
                .send({
                    negotiationId: 'invalid_negotiation_id',
                    sellerId: 'some_seller',
                    finalPrice: 12000000
                })
                .expect(404)
                .expect((res) => {
                    expect(res.body.message).toContain('not found');
                });

            console.log('   ✅ Négociation inexistante gérée (404)');
        });
    });

});