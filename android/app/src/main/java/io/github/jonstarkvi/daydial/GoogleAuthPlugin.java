package io.github.jonstarkvi.daydial;

import android.app.Activity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import java.util.Arrays;

@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {
  private ActivityResultLauncher<IntentSenderRequest> launcher;
  private PluginCall waiting;

  @Override
  public void load() {
    launcher = getActivity().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), res -> {
      PluginCall call = waiting;
      waiting = null;
      if (call == null) return;
      if (res.getResultCode() != Activity.RESULT_OK) { call.reject("cancelled"); return; }
      try {
        finish(call, Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(res.getData()));
      } catch (ApiException e) { call.reject("Sign-in failed (" + e.getStatusCode() + ")"); }
    });
  }

  @PluginMethod
  public void getToken(PluginCall call) {
    AuthorizationRequest request = AuthorizationRequest.builder().setRequestedScopes(Arrays.asList(
        new Scope("https://www.googleapis.com/auth/drive.appdata"), new Scope("openid"), new Scope("email"), new Scope("profile"))).build();
    Identity.getAuthorizationClient(getActivity()).authorize(request)
        .addOnSuccessListener(result -> {
          if (result.hasResolution()) {
            waiting = call;
            launcher.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
          } else finish(call, result);
        })
        .addOnFailureListener(e -> call.reject("Sign-in failed: " + e.getMessage()));
  }

  private void finish(PluginCall call, AuthorizationResult result) {
    if (result.getAccessToken() == null) call.reject("No access token");
    else call.resolve(new JSObject().put("token", result.getAccessToken()));
  }
}
