package eg.sanay3y.app;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;

/* استقبال تنبيهات FCM وعرضها، وتسجيل توكن الجهاز عند الـWorker
   تحت uid بتاع الفني — نفس المكان اللي تنبيهات المتصفح بتتخزن فيه. */
public class PushService extends FirebaseMessagingService {

    static final String WORKER = "https://sanay3y-push.ahmedmohamedkhalaf2010.workers.dev";
    static final String PREFS = "sanay3y";

    /* حالة التسجيل: الموقع بيسأل عنها عشان ما يقولش للفني «التنبيهات شغالة» وهو مش مسجل */
    public static volatile String STATE = "idle";
    public static volatile String ERR = "";

    static void register(Context c, String uid) {
        if (uid == null || uid.trim().isEmpty()) return;
        SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sp.edit().putString("uid", uid).apply();
        final Context ctx = c.getApplicationContext();
        STATE = "pending";
        ERR = "";
        FirebaseMessaging.getInstance().getToken()
                .addOnSuccessListener(t -> post(ctx, uid, t))
                .addOnFailureListener(e -> { STATE = "error"; ERR = String.valueOf(e.getMessage()); });
    }

    static void post(Context c, String uid, String token) {
        if (uid == null || token == null) return;
        final String body = "{\"uid\":\"" + uid.replace("\\", "").replace("\"", "") + "\",\"token\":\"" + token + "\"}";
        final Context ctx = c.getApplicationContext();
        new Thread(() -> {
            HttpURLConnection con = null;
            try {
                con = (HttpURLConnection) new URL(WORKER + "/fcm/sub").openConnection();
                con.setRequestMethod("POST");
                con.setConnectTimeout(15000);
                con.setReadTimeout(15000);
                con.setDoOutput(true);
                con.setRequestProperty("content-type", "application/json");
                OutputStream os = con.getOutputStream();
                os.write(body.getBytes("UTF-8"));
                os.close();
                int code = con.getResponseCode();
                if (code >= 200 && code < 300) { STATE = "ok"; ERR = ""; }
                else { STATE = "error"; ERR = "HTTP " + code; }
            } catch (Exception e) {
                STATE = "error";
                ERR = String.valueOf(e.getMessage());
            } finally {
                if (con != null) con.disconnect();
            }
        }).start();
    }

    @Override
    public void onNewToken(String token) {
        String uid = getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("uid", null);
        if (uid != null && !uid.isEmpty()) post(this, uid, token);
    }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        String title = "صنايعي";
        String body = "";
        if (m.getNotification() != null) {
            if (m.getNotification().getTitle() != null) title = m.getNotification().getTitle();
            if (m.getNotification().getBody() != null) body = m.getNotification().getBody();
        }
        Map<String, String> d = m.getData();
        if (d != null) {
            if (d.get("title") != null && !d.get("title").isEmpty()) title = d.get("title");
            if (d.get("body") != null && !d.get("body").isEmpty()) body = d.get("body");
        }
        show(title, body, d == null ? null : d.get("url"));
    }

    private void show(String title, String body, String url) {
        Intent i = new Intent(this, MainActivity.class);
        i.putExtra("url", url == null ? "" : url);
        i.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(this, (int) (System.currentTimeMillis() % 100000), i, flags);

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, App.CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setContentIntent(pi);
        try {
            NotificationManagerCompat.from(this).notify((int) (System.currentTimeMillis() % 100000), b.build());
        } catch (Throwable ignored) { }
    }
}
