package gn.sila.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Collecte GPS « Je bouge » en arrière-plan.
 *
 * Service de premier plan démarré uniquement quand la personne active « Je
 * bouge » depuis l'application au premier plan : l'autorisation « pendant
 * l'utilisation » suffit alors, aucune autorisation de localisation permanente
 * n'est demandée. Une notification permanente rend la collecte visible et
 * permet de l'arrêter. Les points sont mis en mémoire locale (SharedPreferences)
 * et remis à la page au retour au premier plan.
 */
public class CollecteService extends Service implements LocationListener {

    public static final String ACTION_DEMARRER = "gn.sila.app.COLLECTE_DEMARRER";
    public static final String ACTION_ARRETER = "gn.sila.app.COLLECTE_ARRETER";
    public static final String PREFS = "sila_collecte";
    public static final String CLE_ACTIVE = "active";
    public static final String CLE_POINTS = "points";
    public static final String DIFFUSION_POINT = "gn.sila.app.COLLECTE_POINT";

    private static final String CANAL = "sila_collecte";
    private static final int NOTIFICATION_ID = 4201;
    private static final int MAX_POINTS = 4000;
    private static final long INTERVALLE_MS = 5000L;
    private static final float DISTANCE_M = 10f;

    private LocationManager gestionnaire;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_ARRETER.equals(intent.getAction())) {
            arreter();
            return START_NOT_STICKY;
        }
        demarrer();
        return START_NOT_STICKY;
    }

    private SharedPreferences prefs() {
        return getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private void demarrer() {
        creerNotification();
        prefs().edit().putBoolean(CLE_ACTIVE, true).apply();

        gestionnaire = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (gestionnaire == null) {
            arreter();
            return;
        }
        try {
            if (gestionnaire.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                gestionnaire.requestLocationUpdates(LocationManager.GPS_PROVIDER, INTERVALLE_MS, DISTANCE_M, this);
            }
            if (gestionnaire.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                gestionnaire.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, INTERVALLE_MS * 2, DISTANCE_M * 3, this);
            }
        } catch (SecurityException e) {
            arreter();
        }
    }

    private void arreter() {
        if (gestionnaire != null) {
            try {
                gestionnaire.removeUpdates(this);
            } catch (Exception ignored) {
            }
            gestionnaire = null;
        }
        prefs().edit().putBoolean(CLE_ACTIVE, false).apply();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    private void creerNotification() {
        NotificationManager gestion = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (gestion == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel canal = new NotificationChannel(
                    CANAL,
                    "Collecte de position",
                    NotificationManager.IMPORTANCE_LOW);
            canal.setDescription("Indique que « Je bouge » collecte votre position.");
            gestion.createNotificationChannel(canal);
        }

        Intent ouvrir = new Intent(this, MainActivity.class);
        ouvrir.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent ouvrirIntent = PendingIntent.getActivity(
                this, 0, ouvrir,
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);

        Intent arreter = new Intent(this, CollecteService.class).setAction(ACTION_ARRETER);
        PendingIntent arreterIntent = PendingIntent.getService(
                this, 1, arreter,
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);

        Notification notification = new NotificationCompat.Builder(this, CANAL)
                .setContentTitle("SILA — Collecte active")
                .setContentText("Votre position améliore le trafic. Appuyez sur Arrêter pour cesser.")
                .setSmallIcon(android.R.drawable.ic_menu_mylocation)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(ouvrirIntent)
                .addAction(0, "Arrêter", arreterIntent)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    @Override
    public void onLocationChanged(Location location) {
        try {
            JSONObject point = new JSONObject();
            point.put("lat", location.getLatitude());
            point.put("lng", location.getLongitude());
            point.put("t", location.getTime());
            point.put("precision", location.hasAccuracy() ? location.getAccuracy() : 9999);
            point.put("vitesse", location.hasSpeed() ? location.getSpeed() : JSONObject.NULL);

            synchronized (CollecteService.class) {
                SharedPreferences p = prefs();
                JSONArray points;
                try {
                    points = new JSONArray(p.getString(CLE_POINTS, "[]"));
                } catch (JSONException e) {
                    points = new JSONArray();
                }
                points.put(point);
                while (points.length() > MAX_POINTS) {
                    points.remove(0);
                }
                p.edit().putString(CLE_POINTS, points.toString()).apply();
            }

            Intent diffusion = new Intent(DIFFUSION_POINT);
            diffusion.setPackage(getPackageName());
            diffusion.putExtra("point", point.toString());
            sendBroadcast(diffusion);
        } catch (JSONException ignored) {
        }
    }

    @Override
    public void onProviderEnabled(String provider) {
    }

    @Override
    public void onProviderDisabled(String provider) {
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
