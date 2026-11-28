package com.sentaient.pyramid;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.google.android.play.core.integrity.IntegrityManager;
import com.google.android.play.core.integrity.IntegrityManagerFactory;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Initialize Google Play Integrity API for anti-abuse attestation
        IntegrityManager integrityManager = IntegrityManagerFactory.create(getApplicationContext());
    }
}
