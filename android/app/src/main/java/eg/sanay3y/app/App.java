package eg.sanay3y.app;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

/* إعداد Firebase من غير google-services.json — كل القيم هنا صريحة،
   والـAPI key مش سر: هو نفسه اللي بيتحط جوه أي APK. */
public class App extends Application {

    public static final String CHANNEL_ID = "sanay3y";
    public static final String PROJECT = "sanay3y-fe4de";
    public static final String APP_ID = "1:521868637431:android:178979e0a950c864a9cff2";
    public static final String SENDER = "521868637431";
    public static final String API_KEY = "AIzaSyALgNiS2W5zw-BYRkxuq1er8GxZTC76gy8";
    public static final String BUCKET = "sanay3y-fe4de.firebasestorage.app";

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            if (FirebaseApp.getApps(this).isEmpty()) {
                FirebaseOptions o = new FirebaseOptions.Builder()
                        .setApplicationId(APP_ID)
                        .setProjectId(PROJECT)
                        .setGcmSenderId(SENDER)
                        .setApiKey(API_KEY)
                        .setStorageBucket(BUCKET)
                        .build();
                FirebaseApp.initializeApp(this, o);
            }
        } catch (Throwable ignored) { }
        makeChannel();
    }

    private void makeChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "طلبات صنايعي", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("طلبات الشغل والرسايل");
            ch.enableVibration(true);
            ch.setShowBadge(true);
            nm.createNotificationChannel(ch);
        } catch (Throwable ignored) { }
    }
}
