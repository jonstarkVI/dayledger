package io.github.jonstarkvi.daydial;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(UsagePlugin.class);
    super.onCreate(savedInstanceState);
  }
}
