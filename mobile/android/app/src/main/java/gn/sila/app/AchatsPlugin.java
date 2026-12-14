package gn.sila.app;

import android.app.Activity;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Pont Google Play Billing (abonnements numériques).
 *
 * Le plugin ne fait qu'ouvrir l'écran d'achat Google Play et renvoyer le jeton
 * d'achat. Aucun droit n'est accordé ici : le serveur SILA revérifie le reçu
 * auprès de l'API Google avant d'activer l'abonnement.
 */
@CapacitorPlugin(name = "Achats")
public class AchatsPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient facturation;
    private PluginCall appelEnAttente;
    private Runnable apresConnexion;

    @Override
    public void load() {
        facturation = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(
                        PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .build();
        demarrerConnexion();
    }

    private void demarrerConnexion() {
        if (facturation == null || facturation.isReady()) {
            executerApresConnexion();
            return;
        }
        facturation.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult resultat) {
                if (resultat.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    executerApresConnexion();
                } else if (appelEnAttente != null) {
                    appelEnAttente.reject("FACTURATION_INDISPONIBLE");
                    appelEnAttente = null;
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // La prochaine action relancera la connexion.
            }
        });
    }

    private void executerApresConnexion() {
        if (apresConnexion != null) {
            Runnable action = apresConnexion;
            apresConnexion = null;
            action.run();
        }
    }

    @PluginMethod
    public void acheter(PluginCall call) {
        final String produit = call.getString("produit", "");
        if (produit.isEmpty()) {
            call.reject("PRODUIT_MANQUANT");
            return;
        }
        appelEnAttente = call;
        apresConnexion = () -> lancerAchat(produit);
        demarrerConnexion();
    }

    private void lancerAchat(String produit) {
        List<QueryProductDetailsParams.Product> liste = new ArrayList<>();
        liste.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(produit)
                .setProductType(BillingClient.ProductType.SUBS)
                .build());
        QueryProductDetailsParams parametres = QueryProductDetailsParams.newBuilder().setProductList(liste).build();

        facturation.queryProductDetailsAsync(parametres, (resultat, reponseProduits) -> {
            List<ProductDetails> details = reponseProduits == null ? null : reponseProduits.getProductDetailsList();
            if (resultat.getResponseCode() != BillingClient.BillingResponseCode.OK || details == null || details.isEmpty()) {
                echouer("PRODUIT_INTROUVABLE");
                return;
            }
            ProductDetails produitDetails = details.get(0);
            if (produitDetails.getSubscriptionOfferDetails() == null || produitDetails.getSubscriptionOfferDetails().isEmpty()) {
                echouer("OFFRE_INTROUVABLE");
                return;
            }
            String offre = produitDetails.getSubscriptionOfferDetails().get(0).getOfferToken();

            BillingFlowParams parametresAchat = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(Arrays.asList(
                            BillingFlowParams.ProductDetailsParams.newBuilder()
                                    .setProductDetails(produitDetails)
                                    .setOfferToken(offre)
                                    .build()))
                    .build();

            Activity activite = getActivity();
            if (activite == null) {
                echouer("ACTIVITE_INDISPONIBLE");
                return;
            }
            BillingResult lancement = facturation.launchBillingFlow(activite, parametresAchat);
            if (lancement.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                echouer("ACHAT_IMPOSSIBLE");
            }
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult resultat, List<Purchase> achats) {
        if (appelEnAttente == null) return;

        if (resultat.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            echouer("ANNULE");
            return;
        }
        if (resultat.getResponseCode() != BillingClient.BillingResponseCode.OK || achats == null) {
            echouer("ACHAT_ECHOUE");
            return;
        }

        for (Purchase achat : achats) {
            if (achat.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                JSObject reponse = new JSObject();
                reponse.put("statut", "en_attente");
                appelEnAttente.resolve(reponse);
                appelEnAttente = null;
                return;
            }
            if (achat.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                acquitter(achat);
                JSObject reponse = new JSObject();
                reponse.put("transactionId", achat.getPurchaseToken());
                reponse.put("produit", achat.getProducts().isEmpty() ? "" : achat.getProducts().get(0));
                reponse.put("plateforme", "android");
                reponse.put("statut", "actif");
                appelEnAttente.resolve(reponse);
                appelEnAttente = null;
                return;
            }
        }
        echouer("ACHAT_ECHOUE");
    }

    private void acquitter(Purchase achat) {
        if (achat.isAcknowledged()) return;
        AcknowledgePurchaseParams parametres = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(achat.getPurchaseToken())
                .build();
        facturation.acknowledgePurchase(parametres, resultat -> {
        });
    }

    private void echouer(String motif) {
        if (appelEnAttente != null) {
            appelEnAttente.reject(motif);
            appelEnAttente = null;
        }
    }

    @PluginMethod
    public void restaurer(PluginCall call) {
        appelEnAttente = call;
        apresConnexion = () -> facturation.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
                (resultat, achats) -> {
                    JSArray liste = new JSArray();
                    if (resultat.getResponseCode() == BillingClient.BillingResponseCode.OK && achats != null) {
                        for (Purchase achat : achats) {
                            if (achat.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                            if (achat.getProducts().isEmpty()) continue;
                            JSObject element = new JSObject();
                            element.put("transactionId", achat.getPurchaseToken());
                            element.put("produit", achat.getProducts().get(0));
                            liste.put(element);
                        }
                    }
                    JSObject reponse = new JSObject();
                    reponse.put("achats", liste);
                    if (appelEnAttente != null) {
                        appelEnAttente.resolve(reponse);
                        appelEnAttente = null;
                    }
                });
        demarrerConnexion();
    }
}
