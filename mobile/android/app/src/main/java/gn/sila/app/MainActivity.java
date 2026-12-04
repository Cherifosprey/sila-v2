package gn.sila.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugins natifs SILA : collecte GPS en arrière-plan et achats intégrés.
        registerPlugin(CollectePlugin.class);
        registerPlugin(AchatsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
