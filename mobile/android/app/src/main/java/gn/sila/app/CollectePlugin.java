package gn.sila.app;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Pont JavaScript du service de collecte « Je bouge ».
 * Le service n'est démarré que sur action explicite de la personne et
 * s'arrête dès que « Je bouge » est désactivé.
 */
@CapacitorPlugin(name = "Collecte")
public class CollectePlugin extends Plugin {

    private BroadcastReceiver recepteur;

    @Override
    public void load() {
        recepteur = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String brut = intent.getStringExtra("point");
                if (brut == null) return;
                try {
                    JSObject point = new JSObject(brut);
                    notifyListeners("position", point);
                } catch (JSONException ignored) {
                }
            }
        };
        IntentFilter filtre = new IntentFilter(CollecteService.DIFFUSION_POINT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(recepteur, filtre, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(recepteur, filtre);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (recepteur != null) {
            try {
                getContext().unregisterReceiver(recepteur);
            } catch (Exception ignored) {
            }
            recepteur = null;
        }
        super.handleOnDestroy();
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(CollecteService.PREFS, Context.MODE_PRIVATE);
    }

    private JSObject etatCourant() {
        JSObject etat = new JSObject();
        etat.put("actif", prefs().getBoolean(CollecteService.CLE_ACTIVE, false));
        etat.put("points", nombrePoints());
        return etat;
    }

    private int nombrePoints() {
        try {
            return new JSArray(prefs().getString(CollecteService.CLE_POINTS, "[]")).length();
        } catch (JSONException e) {
            return 0;
        }
    }

    @PluginMethod
    public void demarrer(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED) {
            call.reject("PERMISSION_REFUSEE");
            return;
        }
        Intent intent = new Intent(getContext(), CollecteService.class).setAction(CollecteService.ACTION_DEMARRER);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getContext().startForegroundService(intent);
        } else {
            getContext().startService(intent);
        }
        call.resolve(etatCourant());
    }

    @PluginMethod
    public void arreter(PluginCall call) {
        getContext().stopService(new Intent(getContext(), CollecteService.class));
        prefs().edit().putBoolean(CollecteService.CLE_ACTIVE, false).apply();
        call.resolve(etatCourant());
    }

    @PluginMethod
    public void etat(PluginCall call) {
        call.resolve(etatCourant());
    }

    /** Points accumulés pendant que la page était en arrière-plan. */
    @PluginMethod
    public void recupererPoints(PluginCall call) {
        String brut = prefs().getString(CollecteService.CLE_POINTS, "[]");
        prefs().edit().putString(CollecteService.CLE_POINTS, "[]").apply();
        JSObject resultat = new JSObject();
        try {
            resultat.put("points", new JSArray(brut));
        } catch (JSONException e) {
            resultat.put("points", new JSArray());
        }
        call.resolve(resultat);
    }

    @PluginMethod
    public void viderPoints(PluginCall call) {
        prefs().edit().putString(CollecteService.CLE_POINTS, "[]").apply();
        call.resolve(etatCourant());
    }

    /** Utilisé par le service pour tracer un point brut si besoin. */
    static JSONObject pointJson(double lat, double lng, long t, float precision) throws JSONException {
        JSONObject point = new JSONObject();
        point.put("lat", lat);
        point.put("lng", lng);
        point.put("t", t);
        point.put("precision", precision);
        return point;
    }
}
