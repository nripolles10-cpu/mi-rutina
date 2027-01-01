package com.nripolles.mirutina;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EnlacePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
