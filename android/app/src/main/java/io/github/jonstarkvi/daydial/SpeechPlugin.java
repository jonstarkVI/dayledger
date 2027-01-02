package io.github.jonstarkvi.daydial;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

@CapacitorPlugin(name = "Speech", permissions = { @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO }) })
public class SpeechPlugin extends Plugin {
  private SpeechRecognizer rec;

  @PluginMethod
  public void start(PluginCall call) {
    if (getPermissionState("mic") != PermissionState.GRANTED) requestPermissionForAlias("mic", call, "micResult");
    else listen(call);
  }

  @PermissionCallback
  private void micResult(PluginCall call) {
    if (getPermissionState("mic") == PermissionState.GRANTED) listen(call);
    else call.reject("not-allowed");
  }

  private void listen(PluginCall call) {
    getActivity().runOnUiThread(() -> {
      if (!SpeechRecognizer.isRecognitionAvailable(getContext())) { call.reject("service-not-allowed"); return; }
      release();
      rec = SpeechRecognizer.createSpeechRecognizer(getContext());
      rec.setRecognitionListener(new RecognitionListener() {
        public void onResults(Bundle b) { send(b, true); notifyListeners("end", new JSObject()); }
        public void onPartialResults(Bundle b) { send(b, false); }
        public void onError(int code) {
          String why = code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "no-speech"
              : code == SpeechRecognizer.ERROR_NETWORK || code == SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? "network"
              : code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed" : "failed";
          notifyListeners("error", new JSObject().put("error", why));
          notifyListeners("end", new JSObject());
        }
        public void onReadyForSpeech(Bundle b) {}
        public void onBeginningOfSpeech() {}
        public void onRmsChanged(float v) {}
        public void onBufferReceived(byte[] b) {}
        public void onEndOfSpeech() {}
        public void onEvent(int type, Bundle b) {}
      });
      Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
      i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
      i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "en-IN"));
      i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
      rec.startListening(i);
      call.resolve();
    });
  }

  private void send(Bundle b, boolean isFinal) {
    ArrayList<String> words = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
    if (words != null && !words.isEmpty()) notifyListeners("result", new JSObject().put("text", words.get(0)).put("final", isFinal));
  }

  private void release() {
    if (rec != null) { rec.destroy(); rec = null; }
  }

  @PluginMethod
  public void stop(PluginCall call) {
    getActivity().runOnUiThread(() -> { if (rec != null) rec.stopListening(); call.resolve(); });
  }

  @PluginMethod
  public void abort(PluginCall call) {
    getActivity().runOnUiThread(() -> { release(); notifyListeners("end", new JSObject()); call.resolve(); });
  }
}
